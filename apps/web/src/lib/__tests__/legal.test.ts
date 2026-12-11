import { describe, it, expect } from "vitest";
import { privacyPolicy, termsOfService } from "../legal";

describe("legal content", () => {
  describe("privacy policy", () => {
    it("has a title and date", () => {
      expect(privacyPolicy.title).toBeTruthy();
      expect(privacyPolicy.date).toBeTruthy();
      expect(privacyPolicy.contact).toBeTruthy();
    });

    it("has the required sections", () => {
      const headings = privacyPolicy.body.map((s) => s.heading);
      expect(headings).toContain("What we collect");
      expect(headings).toContain("How we use the data");
      expect(headings).toContain("What we do not collect");
      expect(headings).toContain("How long we keep data");
      expect(headings).toContain("Raw message text and files are not logged");
      expect(headings).toContain("Who we share data with");
      expect(headings).toContain("How you control your data");
      expect(headings).toContain("Children");
      expect(headings).toContain("Grievance contact");
      expect(headings).toContain("Digital Personal Data Protection Act, 2023 (India)");
    });

    it("does not claim we collect feedback server-side", () => {
      const whatWeCollect = privacyPolicy.body.find(
        (s) => s.heading === "What we collect"
      );
      expect(whatWeCollect).toBeTruthy();
      expect(whatWeCollect!.sections).toBeTruthy();
      const feedbackSubSection = whatWeCollect!.sections!.find(
        (s) => s.title === "Feedback in the app"
      );
      expect(feedbackSubSection).toBeTruthy();
      expect(feedbackSubSection!.items).toBeTruthy();
      const feedbackText = (feedbackSubSection!.items || []).join(" ").toLowerCase();
      expect(feedbackText).toContain("device only");
      expect(feedbackText).toContain("not sent to our servers");
    });
  });

  describe("terms of service", () => {
    it("has a title and date", () => {
      expect(termsOfService.title).toBeTruthy();
      expect(termsOfService.date).toBeTruthy();
      expect(termsOfService.contact).toBeTruthy();
    });

    it("states a result is a warning signal, not proof", () => {
      const notPromiseSection = termsOfService.body.find(
        (s) => s.heading === "What the Service does not promise"
      );
      expect(notPromiseSection).toBeTruthy();
      const text = notPromiseSection!.items.join(" ").toLowerCase();
      expect(text).toContain("warning signal");
      expect(text).toContain("not proof");
    });

    it("mentions governing law in India", () => {
      const lawSection = termsOfService.body.find(
        (s) => s.heading === "Governing law"
      );
      expect(lawSection).toBeTruthy();
      const text = lawSection!.items.join(" ").toLowerCase();
      expect(text).toContain("india");
    });
  });
});
