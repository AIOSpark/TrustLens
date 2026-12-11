import "package:flutter/material.dart";

class DesignTokens {
  static const Color background = Color(0xFF080B12);
  static const Color surface = Color(0xFF111722);
  static const Color elevated = Color(0xFF192231);
  static const Color accent = Color(0xFFFF2D2D);
  static const Color text = Color(0xFFFFFFFF);
  static const Color secondary = Color(0xFFAAB4C3);
  static const Color success = Color(0xFF22C58B);
  static const Color warning = Color(0xFFF5B942);
  static const Color danger = Color(0xFFFF4545);
  static const Color border = Color(0xFF283344);
}

class AppTheme {
  static ThemeData get appTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: const ColorScheme.dark(
        primary: DesignTokens.accent,
        secondary: DesignTokens.secondary,
        surface: DesignTokens.surface,
        error: DesignTokens.danger,
        onPrimary: DesignTokens.text,
        onSecondary: DesignTokens.text,
        onSurface: DesignTokens.text,
        onError: DesignTokens.text,
      ),
      scaffoldBackgroundColor: DesignTokens.background,
      appBarTheme: AppBarTheme(
        backgroundColor: DesignTokens.surface,
        foregroundColor: DesignTokens.text,
        elevation: 0,
        centerTitle: true,
        titleTextStyle: const TextStyle(
          color: DesignTokens.text,
          fontSize: 20,
          fontWeight: FontWeight.w600,
        ),
      ),
      cardTheme: CardTheme(
        color: DesignTokens.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: DesignTokens.border, width: 1),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: DesignTokens.accent,
          foregroundColor: DesignTokens.text,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: DesignTokens.text,
          side: const BorderSide(color: DesignTokens.border, width: 1),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: DesignTokens.accent,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: DesignTokens.elevated,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: DesignTokens.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: DesignTokens.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: DesignTokens.accent, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: DesignTokens.danger),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: DesignTokens.danger, width: 2),
        ),
        labelStyle: const TextStyle(color: DesignTokens.secondary),
        hintStyle: const TextStyle(color: DesignTokens.secondary),
        errorStyle: const TextStyle(color: DesignTokens.danger),
      ),
      textTheme: const TextTheme(
        displayLarge: TextStyle(
          color: DesignTokens.text,
          fontSize: 36,
          fontWeight: FontWeight.w700,
          letterSpacing: -0.5,
        ),
        displayMedium: TextStyle(
          color: DesignTokens.text,
          fontSize: 28,
          fontWeight: FontWeight.w700,
        ),
        displaySmall: TextStyle(
          color: DesignTokens.text,
          fontSize: 24,
          fontWeight: FontWeight.w600,
        ),
        headlineMedium: TextStyle(
          color: DesignTokens.text,
          fontSize: 20,
          fontWeight: FontWeight.w600,
        ),
        headlineSmall: TextStyle(
          color: DesignTokens.text,
          fontSize: 18,
          fontWeight: FontWeight.w600,
        ),
        titleLarge: TextStyle(
          color: DesignTokens.text,
          fontSize: 17,
          fontWeight: FontWeight.w600,
        ),
        titleMedium: TextStyle(
          color: DesignTokens.text,
          fontSize: 15,
          fontWeight: FontWeight.w500,
        ),
        bodyLarge: TextStyle(
          color: DesignTokens.text,
          fontSize: 17,
          height: 1.45,
        ),
        bodyMedium: TextStyle(
          color: DesignTokens.secondary,
          fontSize: 15,
          height: 1.45,
        ),
        labelLarge: TextStyle(
          color: DesignTokens.text,
          fontSize: 15,
          fontWeight: FontWeight.w500,
        ),
      ),
      dividerTheme: const DividerThemeData(
        color: DesignTokens.border,
        thickness: 1,
        space: 1,
      ),
      iconTheme: const IconThemeData(color: DesignTokens.secondary),
      chipTheme: ChipThemeData(
        backgroundColor: DesignTokens.elevated,
        labelStyle: const TextStyle(color: DesignTokens.text),
        side: const BorderSide(color: DesignTokens.border),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: DesignTokens.elevated,
        contentTextStyle: const TextStyle(color: DesignTokens.text),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }
}

final ThemeData appTheme = AppTheme.appTheme;

Color resultColorFor(String classification) {
  switch (classification) {
    case "high_risk":
      return DesignTokens.danger;
    case "suspicious":
      return DesignTokens.warning;
    case "uncertain":
      return DesignTokens.secondary;
    case "no_known_warning_found":
      return DesignTokens.success;
    default:
      return DesignTokens.secondary;
  }
}
