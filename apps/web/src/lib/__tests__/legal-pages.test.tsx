import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import PrivacyPage from "../../app/privacy/page";
import TermsPage from "../../app/terms/page";
import { PRIVACY_EMAIL, SUPPORT_EMAIL, DOCUMENT_DATE } from "../../config";

describe("legal pages", () => {
  it("renders the privacy policy page with its content and contact", () => {
    const html = renderToStaticMarkup(<PrivacyPage />);

    expect(html).toContain("TrustLens Privacy Policy");
    expect(html).toContain(DOCUMENT_DATE);
    expect(html).toContain(PRIVACY_EMAIL);
    expect(html).toContain("What we collect");
    expect(html).toContain("Raw message text and files are not logged");
  });

  it("renders the terms page with its content and contact", () => {
    const html = renderToStaticMarkup(<TermsPage />);

    expect(html).toContain("TrustLens Terms of Service");
    expect(html).toContain(DOCUMENT_DATE);
    expect(html).toContain(SUPPORT_EMAIL);
    expect(html).toContain("What the Service does not promise");
    expect(html).toContain("Governing law");
  });
});
