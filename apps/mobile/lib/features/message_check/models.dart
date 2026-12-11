class CheckResult {
  final String checkId;
  final String classification;
  final String confidence;
  final String summary;
  final List<ResultSignal> signals;
  final List<String> limitations;
  final List<String> recommendedActions;
  final String language;
  final String createdAt;

  CheckResult({
    required this.checkId,
    required this.classification,
    required this.confidence,
    required this.summary,
    required this.signals,
    required this.limitations,
    required this.recommendedActions,
    required this.language,
    required this.createdAt,
  });

  factory CheckResult.fromJson(Map<String, dynamic> json) {
    return CheckResult(
      checkId: json["checkId"]?.toString() ?? "",
      classification: json["classification"]?.toString() ?? "uncertain",
      confidence: json["confidence"]?.toString() ?? "low",
      summary: json["summary"]?.toString() ?? "",
      signals: (json["signals"] as List<dynamic>? ?? [])
          .map((s) => ResultSignal.fromJson(s as Map<String, dynamic>))
          .toList(),
      limitations: (json["limitations"] as List<dynamic>? ?? [])
          .map((l) => l.toString())
          .toList(),
      recommendedActions: (json["recommendedActions"] as List<dynamic>? ?? [])
          .map((a) => a.toString())
          .toList(),
      language: json["language"]?.toString() ?? "en",
      createdAt: json["createdAt"]?.toString() ?? "",
    );
  }
}

class ResultSignal {
  final String type;
  final String severity;
  final String source;
  final String explanation;

  ResultSignal({
    required this.type,
    required this.severity,
    required this.source,
    required this.explanation,
  });

  factory ResultSignal.fromJson(Map<String, dynamic> json) {
    return ResultSignal(
      type: json["type"]?.toString() ?? "unknown",
      severity: json["severity"]?.toString() ?? "low",
      source: json["source"]?.toString() ?? "content_analysis",
      explanation: json["explanation"]?.toString() ?? "",
    );
  }
}
