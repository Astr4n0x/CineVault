-keepattributes *Annotation*
-keepattributes Signature
-keepattributes InnerClasses
-keepattributes EnclosingMethod

# kotlinx.serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.SerializationKt
-keep,includedescriptorclasses class com.cinevault.tv.data.**$$serializer { *; }
-keepclassmembers class com.cinevault.tv.data.** {
    *** Companion;
}
-keepclasseswithmembers class com.cinevault.tv.data.** {
    kotlinx.serialization.KSerializer serializer(...);
}
