import "../l10n/localizations.dart";
import "api_client.dart";
import "api_config.dart";

/// Turn an API error code into text from the translation files.
String apiErrorText(AppLocalizations l10n, ApiErrorCode? code) {
  switch (code) {
    case ApiErrorCode.network:
      return "${l10n.translate("errorNetwork")}\n${_apiAddress()}";
    case ApiErrorCode.timeout:
      return "${l10n.translate("errorTimeout")}\n${_apiAddress()}";
    case ApiErrorCode.unauthorized:
      return l10n.translate("errorSessionExpired");
    case ApiErrorCode.rateLimited:
      return l10n.translate("errorRateLimited");
    case ApiErrorCode.invalidInput:
      return l10n.translate("errorInvalidInput");
    case ApiErrorCode.notAvailable:
      return l10n.translate("errorNotAvailable");
    case ApiErrorCode.notFound:
      return l10n.translate("errorNotFound");
    case ApiErrorCode.forbidden:
      return l10n.translate("errorForbidden");
    case ApiErrorCode.conflict:
      return l10n.translate("errorConflict");
    case ApiErrorCode.circleFull:
      return l10n.translate("errorCircleFull");
    case ApiErrorCode.alreadyMember:
      return l10n.translate("errorAlreadyMember");
    case ApiErrorCode.invalidInviteCode:
      return l10n.translate("errorInvalidInviteCode");
    case ApiErrorCode.ownerCannotLeave:
      return l10n.translate("errorOwnerCannotLeave");
    case ApiErrorCode.notOwner:
      return l10n.translate("errorNotOwner");
    case ApiErrorCode.notAuthor:
      return l10n.translate("errorNotAuthor");
    case ApiErrorCode.invalidCredentials:
      return l10n.translate("invalidCredentials");
    case ApiErrorCode.duplicateAccount:
      return l10n.translate("duplicateAccount");
    case ApiErrorCode.accountSuspended:
      return l10n.translate("accountSuspended");
    case ApiErrorCode.server:
    case null:
      return l10n.translate("errorServer");
  }
}

/// The API address the app tried to reach. Never throws.
String _apiAddress() {
  final address = ApiConfig.safeBaseUrl;
  return address.isEmpty ? "API_BASE_URL is not set" : address;
}
