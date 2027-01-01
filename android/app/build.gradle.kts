plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Release signing comes from the environment (set by the GitHub workflow from repository secrets).
// Without it the APK is signed with a throw-away debug key, which is fine for testing but can't be updated in place.
val ksPath: String? = System.getenv("CF_KEYSTORE")

android {
    namespace = "com.cfmobile.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.cfmobile.app"
        minSdk = 24
        targetSdk = 34
        versionCode = (System.getenv("CF_VERSION_CODE") ?: "1").toInt()
        versionName = System.getenv("CF_VERSION_NAME") ?: "0.1.0"
    }

    signingConfigs {
        if (ksPath != null && File(ksPath).exists()) {
            create("release") {
                storeFile = File(ksPath)
                storePassword = System.getenv("CF_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("CF_KEY_ALIAS")
                keyPassword = System.getenv("CF_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
