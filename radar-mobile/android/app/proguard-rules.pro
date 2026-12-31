# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# Capacitor köprüsü ve eklentileri (yansıma ile çağrılır)
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
-keepclassmembers class * { @com.getcapacitor.PluginMethod public *; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-keep class io.github.meak60.havaradari.** { *; }
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# WorkManager / Room (bildirim zamanlayıcısı; veritabanı sınıfı yansıma ile oluşturulur)
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class androidx.work.impl.** { *; }
-keep class androidx.room.** { *; }
-keep class androidx.startup.** { *; }
-keep class * implements androidx.startup.Initializer { <init>(); }
# -dontobfuscate KULLANMA: R8 yardımcı metotları com.android.tools.r8.RecordTag adıyla kalır,
# Android 16'da sistemdeki aynı adlı sınıf öne geçer (NoSuchMethodError) ve uygulama açılışta kapanır.
# Hata kayıtları Play'de mapping ile okunur; satır bilgisi korunur:
-keepattributes SourceFile,LineNumberTable
