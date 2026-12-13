class CheckHistoryItem {
  final String checkId;
  final String type;
  final String classification;
  final String confidence;
  final String summary;
  final String createdAt;

  CheckHistoryItem({
    required this.checkId,
    required this.type,
    required this.classification,
    required this.confidence,
    required this.summary,
    required this.createdAt,
  });

  factory CheckHistoryItem.fromJson(Map<String, dynamic> json) {
    return CheckHistoryItem(
      checkId: json["checkId"]?.toString() ?? "",
      type: json["type"]?.toString() ?? "",
      classification: json["classification"]?.toString() ?? "uncertain",
      confidence: json["confidence"]?.toString() ?? "low",
      summary: json["summary"]?.toString() ?? "",
      createdAt: json["createdAt"]?.toString() ?? "",
    );
  }
}

class FamilyCircle {
  final String id;
  final String name;
  final String ownerId;
  final String? inviteCode;
  final int memberCount;
  final String createdAt;

  FamilyCircle({
    required this.id,
    required this.name,
    required this.ownerId,
    required this.inviteCode,
    required this.memberCount,
    required this.createdAt,
  });

  factory FamilyCircle.fromJson(Map<String, dynamic> json) {
    return FamilyCircle(
      id: json["id"]?.toString() ?? "",
      name: json["name"]?.toString() ?? "",
      ownerId: json["ownerId"]?.toString() ?? "",
      inviteCode: json["inviteCode"]?.toString(),
      memberCount: (json["memberCount"] as num?)?.toInt() ?? 0,
      createdAt: json["createdAt"]?.toString() ?? "",
    );
  }
}

class FamilyMember {
  final String id;
  final String displayName;
  final String joinedAt;

  FamilyMember({
    required this.id,
    required this.displayName,
    required this.joinedAt,
  });

  factory FamilyMember.fromJson(Map<String, dynamic> json) {
    return FamilyMember(
      id: json["id"]?.toString() ?? "",
      displayName: json["displayName"]?.toString() ?? "",
      joinedAt: json["joinedAt"]?.toString() ?? "",
    );
  }
}

class FamilyAlert {
  final String id;
  final String userId;
  final String checkType;
  final String classification;
  final String reason;
  final String createdAt;
  final bool sharedContent;

  FamilyAlert({
    required this.id,
    this.userId = "",
    required this.checkType,
    required this.classification,
    required this.reason,
    required this.createdAt,
    required this.sharedContent,
  });

  factory FamilyAlert.fromJson(Map<String, dynamic> json) {
    return FamilyAlert(
      id: json["id"]?.toString() ?? "",
      userId: json["userId"]?.toString() ?? "",
      checkType: json["checkType"]?.toString() ?? "",
      classification: json["classification"]?.toString() ?? "high_risk",
      reason: json["reason"]?.toString() ?? "",
      createdAt: json["createdAt"]?.toString() ?? "",
      sharedContent: json["sharedContent"] as bool? ?? false,
    );
  }

  FamilyAlert copyWith({bool? sharedContent}) {
    return FamilyAlert(
      id: id,
      userId: userId,
      checkType: checkType,
      classification: classification,
      reason: reason,
      createdAt: createdAt,
      sharedContent: sharedContent ?? this.sharedContent,
    );
  }
}

class AuthSession {
  final String accessToken;
  final String refreshToken;
  final String userId;
  final String email;

  AuthSession({
    required this.accessToken,
    required this.refreshToken,
    required this.userId,
    required this.email,
  });
}
