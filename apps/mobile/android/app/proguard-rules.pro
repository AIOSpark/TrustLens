# ProGuard rules for TrustLens release build
# Keep Flutter engine classes
-keep class io.flutter.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.util.** { *; }
-keep class io.flutter.view.** { *; }
-keep class io.flutter.accessibility.** { *; }
-keep class io.flutter.phrase.** { *; }

# Keep GoRouter
-keep class go_router.** { *; }

# Keep URL launcher
-keep class com.baseflow.** { *; }

# Keep shared_preferences
-keep class io.flutter.plugins.sharedpreferences.** { *; }

# Keep intl
-keep class com.ibm.** { *; }

# Keep R8 from stripping Flutter generated classes
-keep class * extends io.flutter.embedding.* { *; }

# Keep Android entry points and Play Core
-dontwarn com.google.android.play.core.**
-keep class in.aiospark.trustlens.MainActivity { *; }
-keep class * extends android.app.Activity { *; }

# Obfuscation
-allowaccessmodification
