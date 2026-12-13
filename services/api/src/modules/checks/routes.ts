import Fastify, { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import {
  messageCheckRequest,
  urlCheckRequest,
  phoneCheckRequest,
  qrCheckRequest,
  documentCheckRequest,
  jobOfferCheckRequest,
  checkResponse,
  checksListResponse,
  notImplementedResponse,
  paginationQuery,
} from "@trustlens/contracts";
import { config } from "../../config/index.js";
import { db } from "../../providers/mongodb.js";
import { ObjectId } from "mongodb";
import { evaluate, createSignal } from "@trustlens/risk-engine";
import type { RiskSignal } from "@trustlens/risk-engine";
import { analyzeMessage } from "./message.js";
import { analyzePhone, describePhoneNumber } from "./phone.js";
import { analyzeJobOffer } from "./job_offer.js";
import { safeFetchUrl, buildUrlSignals, buildSummary, createMessageSignal } from "./helpers.js";
import { SIGNAL_SOURCES, SIGNAL_EXPLANATIONS, type SignalType } from "@trustlens/risk-engine";
import { extractTextFromFile, OcrError, isOcrAvailable } from "../../providers/ocr.js";
import { analyzeQrPayload, parseQrPayload } from "./qr.js";
import { buildAuthHook } from "../../security/auth-middleware.js";
import { maskContentPreview } from "../../plugins/logging.js";
// Re-export createMessageSignal aliased as createSignal, plus SignalType, SIGNAL_SOURCES, SIGNAL_EXPLANATIONS for message.ts

export { parseQrPayload };

export function checksRoutes(app: FastifyInstance, cfg: typeof config): void {
  const collection = () => db().collection("checks");

  // Every check and history route needs a signed-in user.
  const auth = buildAuthHook();

  // Message check — analyzes text for phishing/smishing indicators
  app.post("/checks/message", {
    preHandler: [auth],
    schema: {
      body: messageCheckRequest,
      response: {
        200: checkResponse,
        400: { type: "object", properties: { success: false } },
        401: { type: "object", properties: { success: false } },
        413: { type: "object", properties: { success: false } },
        429: { type: "object", properties: { success: false } },
      },
    },
  }, async (req: FastifyRequest<{ Body: { text: string; language?: string; saveHistory?: boolean } }>, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to check a message." },
      });
    }

    const body = req.body as { text: string; language?: string; saveHistory?: boolean };
    const text = body.text.trim();
    const language = body.language ?? "en";
    const saveHistory = body.saveHistory !== false;

    // Length validation
    if (text.length === 0) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "Message text is required." },
      });
    }

    if (text.length > cfg.maxFileSizeBytes) {
      return reply.code(413).send({
        success: false,
        error: { code: "TEXT_TOO_LONG", message: `Message must be under ${cfg.maxFileSizeBytes} characters.` },
      });
    }

    // Analyze the message and run risk engine
    const signals = analyzeMessage(text);
    const result = evaluate({ signals });

    // Build the response
    const responsePayload = {
      checkId: `check_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type: "message",
      classification: result.classification,
      confidence: result.confidence,
      summary: buildSummary(result),
      signals: result.signals.map((s) => ({
        type: s.type,
        severity: s.severity,
        explanation: s.explanation,
        source: s.source,
        sourceReference: s.sourceReference ?? undefined,
        observedAt: s.observedAt ?? new Date().toISOString(),
      })),
      limitations: result.limitations,
      recommendedActions: result.recommendedActions,
      language,
      createdAt: new Date().toISOString(),
    };

    // Store in history if requested
    if (saveHistory) {
      await collection().insertOne({
        _id: new ObjectId(),
        checkId: responsePayload.checkId,
        type: "message",
        userId: user.sub,
        result: {
          classification: result.classification,
          confidence: result.confidence,
          summary: responsePayload.summary,
          signals: result.signals,
          limitations: result.limitations,
          recommendedActions: result.recommendedActions,
        },
        language,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
      });
    }

    // Redacted logging only: no part of the message text is written.
    req.log.info({
      event: "message_check",
      checkId: responsePayload.checkId,
      classification: result.classification,
      confidence: result.confidence,
      signalCount: result.signals.length,
      textPreview: maskContentPreview(text),
      textLength: text.length,
    });

    return reply.code(200).send(responsePayload);
  });


  // URL check — fetches and analyzes a URL for phishing indicators
  app.post("/checks/url", {
    preHandler: [auth],
    schema: {
      body: urlCheckRequest,
      response: {
        200: checkResponse,
        400: { type: "object", properties: { success: false } },
        401: { type: "object", properties: { success: false } },
        413: { type: "object", properties: { success: false } },
        429: { type: "object", properties: { success: false } },
      },
    },
  }, async (req, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to check a URL." },
      });
    }

    const body = req.body as { url: string; saveHistory?: boolean };
    const url = body.url.trim();
    const saveHistory = body.saveHistory !== false;

    // Validate URL
    if (!url) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "URL is required." },
      });
    }

    // Validate URL format
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_URL", message: "The URL could not be parsed." },
      });
    }

    // Only allow http/https
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return reply.code(400).send({
        success: false,
        error: { code: "UNSUPPORTED_SCHEME", message: "Only http and https URLs are supported." },
      });
    }

    // Check URL length
    if (url.length > cfg.bodySizeLimit) {
      return reply.code(413).send({
        success: false,
        error: { code: "URL_TOO_LONG", message: `URL must be under ${cfg.bodySizeLimit} characters.` },
      });
    }

    // Fetch URL safely
    const fetchResult = await safeFetchUrl(url);
    if (fetchResult.error) {
      return reply.code(400).send({
        success: false,
        error: { code: fetchResult.error.code, message: fetchResult.error.message },
      });
    }

    // Build signals from URL analysis
    const signals = buildUrlSignals(fetchResult, url);

    // Run risk engine
    const result = evaluate({ signals });

    // Build response
    const checkId = `check_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const responsePayload = {
      checkId,
      type: "url",
      classification: result.classification,
      confidence: result.confidence,
      summary: buildSummary(result),
      signals: result.signals.map((s) => ({
        type: s.type,
        severity: s.severity,
        explanation: s.explanation,
        source: s.source,
        sourceReference: s.sourceReference ?? undefined,
        observedAt: s.observedAt ?? new Date().toISOString(),
      })),
      limitations: result.limitations,
      recommendedActions: result.recommendedActions,
      language: "en",
      createdAt: new Date().toISOString(),
    };

    // Store in history
    if (saveHistory) {
      await collection().insertOne({
        _id: new ObjectId(),
        checkId,
        type: "url",
        userId: user.sub,
        result: {
          classification: result.classification,
          confidence: result.confidence,
          summary: responsePayload.summary,
          signals: result.signals,
          limitations: result.limitations,
          recommendedActions: result.recommendedActions,
        },
        language: "en",
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      });
    }

    // Log (redacted): no full URL and no final URL are written.
    req.log.info({
      event: "url_check",
      checkId,
      classification: result.classification,
      confidence: result.confidence,
      signalCount: result.signals.length,
      urlPreview: maskContentPreview(url),
      urlLength: url.length,
      finalUrl: maskContentPreview(fetchResult.finalUrl),
      redirectCount: fetchResult.redirectChain.length,
      contentLength: fetchResult.contentLength,
    });

    return reply.code(200).send(responsePayload);
  });


  // Phone check — India-focused phone number analysis
  app.post("/checks/phone", {
    preHandler: [auth],
    schema: {
      body: phoneCheckRequest,
      response: {
        200: checkResponse,
        400: { type: "object", properties: { success: false } },
        401: { type: "object", properties: { success: false } },
        429: { type: "object", properties: { success: false } },
        501: notImplementedResponse,
      },
    },
  }, async (req, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to check a phone number." },
      });
    }

    const body = req.body as { phoneNumber: string; countryCode?: string; language?: string; saveHistory?: boolean };
    const phoneNumber = body.phoneNumber.trim();
    const language = body.language ?? "en";
    const saveHistory = body.saveHistory !== false;

    if (!phoneNumber) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "Phone number is required." },
      });
    }

    // Analyze the phone number
    const signals = analyzePhone(phoneNumber);
    const result = evaluate({ signals });

    const checkId = `check_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const responsePayload = {
      checkId,
      type: "phone",
      classification: result.classification,
      confidence: result.confidence,
      summary: buildSummary(result),
      signals: result.signals.map((s) => ({
        type: s.type,
        severity: s.severity,
        explanation: s.explanation,
        source: s.source,
        sourceReference: s.sourceReference ?? undefined,
        observedAt: s.observedAt ?? new Date().toISOString(),
      })),
      limitations: result.limitations,
      recommendedActions: result.recommendedActions,
      language,
      phoneNumberDescription: describePhoneNumber(phoneNumber),
      createdAt: new Date().toISOString(),
    };

    // Store in history
    if (saveHistory) {
      await collection().insertOne({
        _id: new ObjectId(),
        checkId,
        type: "phone",
        userId: user.sub,
        result: {
          classification: result.classification,
          confidence: result.confidence,
          summary: responsePayload.summary,
          signals: result.signals,
          limitations: result.limitations,
          recommendedActions: result.recommendedActions,
        },
        language,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      });
    }

    req.log.info({
      event: "phone_check",
      checkId,
      classification: result.classification,
      confidence: result.confidence,
      signalCount: result.signals.length,
      phoneNumber: maskContentPreview(phoneNumber),
      phoneNumberLength: phoneNumber.length,
    });

    return reply.code(200).send(responsePayload);
  });


  // QR check — the app sends the decoded QR text; we decide what it is and run the matching check
  app.post("/checks/qr", {
    preHandler: [auth],
    schema: {
      body: qrCheckRequest,
      response: {
        200: checkResponse,
        400: { type: "object", properties: { success: false } },
        401: { type: "object", properties: { success: false } },
        413: { type: "object", properties: { success: false } },
        429: { type: "object", properties: { success: false } },
      },
    },
  }, async (req: FastifyRequest<{ Body: { payload: string; language?: string; saveHistory?: boolean } }>, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to check a QR code." },
      });
    }

    const body = req.body as { payload: string; language?: string; saveHistory?: boolean };
    const payload = body.payload.trim();
    const language = body.language ?? "en";
    const saveHistory = body.saveHistory !== false;

    if (!payload) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "A QR payload is required." },
      });
    }

    if (payload.length > cfg.bodySizeLimit) {
      return reply.code(413).send({
        success: false,
        error: { code: "PAYLOAD_TOO_LONG", message: `QR payload must be under ${cfg.bodySizeLimit} characters.` },
      });
    }

    // Decide what the QR text is, then run the existing check logic for that type.
    const qrResult = await analyzeQrPayload(payload);
    const type = qrResult.type;

    let signals = qrResult.signals;
    let limitations = qrResult.limitations;

    // For plain text we already ran the message rules. For UPI we already emitted
    // UPI-specific signals. For URL we already fetched and built url signals.
    // For phone we already ran the phone analysis. In every case the envelope is
    // the same shape as the other check routes.

    const result = evaluate({ signals });

    const responsePayload = {
      checkId: `check_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type: "qr",
      classification: result.classification,
      confidence: result.confidence,
      summary: buildSummary(result),
      signals: result.signals.map((s) => ({
        type: s.type,
        severity: s.severity,
        explanation: s.explanation,
        source: s.source,
        sourceReference: s.sourceReference ?? undefined,
        observedAt: s.observedAt ?? new Date().toISOString(),
      })),
      limitations: result.limitations.length > 0 ? result.limitations : limitations,
      recommendedActions: result.recommendedActions,
      language,
      createdAt: new Date().toISOString(),
      qrParsedKind: type,
      qrParsedDetail: qrResult.detail,
    };

    // Store in history if requested
    if (saveHistory) {
      await collection().insertOne({
        _id: new ObjectId(),
        checkId: responsePayload.checkId,
        type: "qr",
        userId: user.sub,
        result: {
          classification: result.classification,
          confidence: result.confidence,
          summary: responsePayload.summary,
          signals: result.signals,
          limitations: responsePayload.limitations,
          recommendedActions: result.recommendedActions,
        },
        language,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      });
    }

    // Log redacted — never the decoded payload text.
    req.log.info({
      event: "qr_check",
      checkId: responsePayload.checkId,
      classification: result.classification,
      confidence: result.confidence,
      signalCount: result.signals.length,
      qrParsedKind: type,
      qrPayloadPreview: maskContentPreview(payload),
      qrPayloadLength: payload.length,
    });

    return reply.code(200).send(responsePayload);
  });

  // Document check — uploads an image or PDF, extracts text, runs checks
  app.post("/checks/document", {
    preHandler: [auth],
    schema: {
      body: documentCheckRequest,
      response: {
        200: checkResponse,
        400: { type: "object", properties: { success: false } },
        401: { type: "object", properties: { success: false } },
        413: { type: "object", properties: { success: false } },
        429: { type: "object", properties: { success: false } },
        501: notImplementedResponse,
      },
    },
  }, async (req, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to check a document." },
      });
    }

    const body = req.body as {
      text?: string;
      fileBase64?: string;
      mimeType?: string;
      fileName?: string;
      saveHistory?: boolean;
    };
    const pastedText = (body.text ?? "").trim();
    const fileBase64 = (body.fileBase64 ?? "").trim();
    const mimeType = body.mimeType?.toLowerCase() ?? "";
    const fileName = body.fileName?.trim() ?? "";
    const saveHistory = body.saveHistory !== false;

    if (!pastedText && !fileBase64) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "Document text or a file is required." },
      });
    }

    // A pasted document text is checked directly. A file is decoded and read with OCR.
    let extractedText = pastedText;
    let fileSize = 0;
    let ocrAvailable = true;

    if (!pastedText) {
      const decoded = Buffer.from(fileBase64, "base64");
      fileSize = decoded.length;
      const maxSize = 10 * 1024 * 1024; // 10 MB

      if (fileSize > maxSize) {
        return reply.code(413).send({
          success: false,
          error: { code: "FILE_TOO_LARGE", message: "The file must be under 10 MB." },
        });
      }

      const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
      if (!allowedTypes.includes(mimeType)) {
        return reply.code(400).send({
          success: false,
          error: { code: "UNSUPPORTED_TYPE", message: "Only JPEG, PNG, and PDF files are supported." },
        });
      }

      // Check magic bytes (PNG: 89504E47, JPEG: FFD8FF, PDF: 25504446)
      const magic = decoded.slice(0, 4);
      let typeOk = false;
      if (mimeType === "image/png" && magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4e && magic[3] === 0x47) {
        typeOk = true;
      } else if (mimeType === "image/jpeg" && magic[0] === 0xff && magic[1] === 0xd8 && magic[2] === 0xff) {
        typeOk = true;
      } else if (mimeType === "application/pdf" && magic[0] === 0x25 && magic[1] === 0x50 && magic[2] === 0x44 && magic[3] === 0x46) {
        typeOk = true;
      }
      if (!typeOk) {
        return reply.code(400).send({
          success: false,
          error: { code: "BAD_FILE", message: "The file does not match its stated type." },
        });
      }

      // Extract text using OCR. On failure or unavailability, return a clear error, never a false "safe".
      ocrAvailable = isOcrAvailable();
      if (!ocrAvailable) {
        return reply.code(501).send({
          success: false,
          error: {
            code: "OCR_UNAVAILABLE",
            message: "OCR is not available on this server. The document could not be checked. Ask your admin to install tesseract-ocr.",
          },
        });
      }
      try {
        extractedText = await extractTextFromFile(decoded, mimeType);
      } catch (err: any) {
        const ocrError = err instanceof OcrError ? err : null;
        return reply.code(400).send({
          success: false,
          error: {
            code: ocrError?.code ?? "OCR_FAILED",
            message: ocrError?.message ?? "Could not read the text from this image. Try a clearer photo.",
          },
        });
      }
    }

    // Run the message rules over the extracted text
    const messageSignals = analyzeMessage(extractedText);

    // Document-specific signals
    const docSignals: RiskSignal[] = [];
    const lower = extractedText.toLowerCase();
    const fieldsRead: string[] = [];

    // Check for Aadhaar / PAN-style numbers
    if (/\b\d{4}\s?\d{4}\s?\d{4}\b/.test(extractedText)) {
      docSignals.push(createSignal("document_inconsistency", "high",
        SIGNAL_SOURCES.content_analysis,
        "The document asks for or contains a 12-digit number in a way that resembles an Aadhaar number. Verify with the official source."
      ));
      fieldsRead.push("aadhaar_like_number");
    }
    if (/[A-Z]{5}[0-9]{4}[A-Z]/.test(extractedText)) {
      docSignals.push(createSignal("document_inconsistency", "high",
        SIGNAL_SOURCES.content_analysis,
        "The document contains a PAN-like identifier. Confirm it is from the official source before sharing."
      ));
      fieldsRead.push("pan_like_id");
    }

    // Photo of a form detection: if image and text is sparse
    if (mimeType.startsWith("image/") && extractedText.split(/\s+/).length < 20) {
      docSignals.push(createSignal("document_inconsistency", "medium",
        SIGNAL_SOURCES.content_analysis,
        "The image contains very little readable text. This could be a photo of a form rather than the form itself."
      ));
      fieldsRead.push("image_sparsity");
    }

    // Pressure wording
    const lowerLines = extractedText.split("\n");
    for (const line of lowerLines) {
      if (/immediately|urgent|within\s+\d+\s+day|act\s+now|your\s+(account|service|benefit)\s+(blocked|limited|suspended)/i.test(line)) {
        docSignals.push(createSignal("payment_pressure", "high",
          SIGNAL_SOURCES.content_analysis,
          "The document contains urgent wording or threats about an account. This is a common pattern in fake notices."
        ));
        fieldsRead.push("pressure_wording");
        break;
      }
    }

    // Mismatched name/logo: if the document mentions a company but the filename doesn't match
    const knownBrands = ["paypal", "amazon", "apple", "microsoft", "google", "whatsapp", "chase", "bank of america"];
    for (const brand of knownBrands) {
      if (fileName && lower.includes(brand) && !fileName.toLowerCase().includes(brand)) {
        docSignals.push(createSignal("company_domain_mismatch", "medium",
          SIGNAL_SOURCES.content_analysis,
          `The document mentions "${brand}" but the file name does not match. Confirm the document is from ${brand} through an official channel.`
        ));
        fieldsRead.push("brand_name_mismatch");
        break;
      }
    }

    // Combine signals and run risk engine
    const allSignals = [...messageSignals, ...docSignals];
    const result = evaluate({ signals: allSignals });

    const checkId = `check_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const responsePayload = {
      checkId,
      type: "document",
      classification: result.classification,
      confidence: result.confidence,
      summary: buildSummary(result),
      signals: result.signals.map((s) => ({
        type: s.type,
        severity: s.severity,
        explanation: s.explanation,
        source: s.source,
        sourceReference: s.sourceReference ?? undefined,
        observedAt: s.observedAt ?? new Date().toISOString(),
      })),
      limitations: result.limitations,
      recommendedActions: result.recommendedActions,
      language: "en",
      createdAt: new Date().toISOString(),
      documentFieldsRead: fieldsRead,
    };

    // Store in history
    if (saveHistory) {
      await collection().insertOne({
        _id: new ObjectId(),
        checkId,
        type: "document",
        userId: user.sub,
        result: {
          classification: result.classification,
          confidence: result.confidence,
          summary: responsePayload.summary,
          signals: result.signals,
          limitations: result.limitations,
          recommendedActions: result.recommendedActions,
        },
        language: "en",
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      });
    }

    // Log (redacted)
    req.log.info({
      event: "document_check",
      checkId,
      classification: result.classification,
      confidence: result.confidence,
      signalCount: result.signals.length,
      fileName: maskContentPreview(fileName),
      fileSize,
      textLength: extractedText.length,
      fieldsRead,
      ocrAvailable,
    });

    return reply.code(200).send(responsePayload);
  });

  // Job offer check — detects fake job offers, recruitment scams
  app.post("/checks/job-offer", {
    preHandler: [auth],
    schema: {
      body: jobOfferCheckRequest,
      response: {
        200: checkResponse,
        400: { type: "object", properties: { success: false } },
        401: { type: "object", properties: { success: false } },
        429: { type: "object", properties: { success: false } },
        501: notImplementedResponse,
      },
    },
  }, async (req, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to check a job offer." },
      });
    }

    const body = req.body as { text: string; companyName?: string; language?: string; saveHistory?: boolean };
    const text = body.text.trim();
    const language = body.language ?? "en";
    const saveHistory = body.saveHistory !== false;

    if (!text) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "Job offer text is required." },
      });
    }

    // Analyze the job offer
    const signals = analyzeJobOffer(text);
    const result = evaluate({ signals });

    const checkId = `check_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const responsePayload = {
      checkId,
      type: "job_offer",
      classification: result.classification,
      confidence: result.confidence,
      summary: buildSummary(result),
      signals: result.signals.map((s) => ({
        type: s.type,
        severity: s.severity,
        explanation: s.explanation,
        source: s.source,
        sourceReference: s.sourceReference ?? undefined,
        observedAt: s.observedAt ?? new Date().toISOString(),
      })),
      limitations: result.limitations,
      recommendedActions: result.recommendedActions,
      language,
      createdAt: new Date().toISOString(),
    };

    // Store in history
    if (saveHistory) {
      await collection().insertOne({
        _id: new ObjectId(),
        checkId,
        type: "job_offer",
        userId: user.sub,
        result: {
          classification: result.classification,
          confidence: result.confidence,
          summary: responsePayload.summary,
          signals: result.signals,
          limitations: result.limitations,
          recommendedActions: result.recommendedActions,
        },
        language,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      });
    }

    req.log.info({
      event: "job_offer_check",
      checkId,
      classification: result.classification,
      confidence: result.confidence,
      signalCount: result.signals.length,
      textPreview: maskContentPreview(text),
      textLength: text.length,
    });

    return reply.code(200).send(responsePayload);
  });


  // GET /checks — list recent checks for the authenticated user
  app.get("/checks", {
    preHandler: [auth],
    schema: {
      querystring: paginationQuery,
      response: {
        200: checksListResponse,
        401: { type: "object", properties: { success: false } },
      },
    },
  }, async (req, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to view your checks." },
      });
    }

    const page = (req.query as any).page ?? 1;
    const limit = (req.query as any).limit ?? 20;
    const skip = (page - 1) * limit;

    const cursor = collection()
      .find({ userId: (user as any).sub })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const checks = await cursor.toArray();
    const total = await collection().countDocuments({ userId: (user as any).sub });

    return {
      checks: checks.map((c) => ({
        checkId: c.checkId.toString(),
        type: c.type,
        classification: c.result?.classification ?? "uncertain",
        confidence: c.result?.confidence ?? "low",
        summary: c.result?.summary ?? "",
        createdAt: c.createdAt.toISOString(),
        expiresAt: c.expiresAt?.toISOString() ?? null,
      })),
      total,
      page,
      limit,
    };
  });

  // GET /checks/:id
  app.get("/checks/:id", {
    preHandler: [auth],
    schema: {
      params: z.object({ id: z.string().uuid().or(z.string().startsWith("check_")) }),
      response: {
        200: checkResponse,
        401: { type: "object", properties: { success: false } },
        404: { type: "object", properties: { success: false } },
      },
    },
  }, async (req, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to view this check." },
      });
    }

    const check = await collection().findOne({
      checkId: (req.params as any).id as string,
      userId: user.sub,
    });

    if (!check) {
      return reply.code(404).send({
        success: false,
        error: { code: "CHECK_NOT_FOUND", message: "No check was found with that ID." },
      });
    }

    return {
      checkId: check.checkId.toString(),
      classification: check.result?.classification ?? "uncertain",
      confidence: check.result?.confidence ?? "low",
      summary: check.result?.summary ?? "",
      signals: (check.result?.signals ?? []).map((s: any) => ({
        type: s.type,
        severity: s.severity,
        explanation: s.explanation,
        source: s.source,
        sourceReference: s.sourceReference ?? undefined,
        observedAt: s.observedAt ?? new Date().toISOString(),
      })),
      limitations: check.result?.limitations ?? [],
      recommendedActions: check.result?.recommendedActions ?? [],
      language: check.language ?? "en",
      createdAt: check.createdAt.toISOString(),
    };
  });

  // DELETE /checks — delete all history for the authenticated user
  app.delete("/checks", {
    preHandler: [auth],
    schema: {
      response: {
        200: { type: "object", properties: { success: true } },
        401: { type: "object", properties: { success: false } },
      },
    },
  }, async (req, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to delete your history." },
      });
    }

    const result = await collection().deleteMany({ userId: (user as any).sub });

    return { success: true };
  });

  // DELETE /checks/:id
  app.delete("/checks/:id", {
    preHandler: [auth],
    schema: {
      params: z.object({ id: z.string().uuid().or(z.string().startsWith("check_")) }),
      response: {
        200: { type: "object", properties: { success: true } },
        401: { type: "object", properties: { success: false } },
        404: { type: "object", properties: { success: false } },
      },
    },
  }, async (req, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You must be signed in to delete a check." },
      });
    }

    const result = await collection().deleteOne({
      checkId: (req.params as any).id as string,
      userId: user.sub,
    });

    if (result.deletedCount === 0) {
      return reply.code(404).send({
        success: false,
        error: { code: "CHECK_NOT_FOUND", message: "No check was found with that ID." },
      });
    }

    return { success: true };
  });
}

export { createMessageSignal as createSignal, SIGNAL_SOURCES, SIGNAL_EXPLANATIONS, type SignalType };
