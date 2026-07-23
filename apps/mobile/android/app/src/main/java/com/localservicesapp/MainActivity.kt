package com.localservicesapp

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

/**
 * T1 scaffold: hosts the placeholder App.tsx registered under the
 * "LocalServicesApp" component name (see ../../../app.json and index.js).
 * Real screens are added starting T4 against the navigation architecture
 * in Phase 5 -- this file itself does not change for that; only App.tsx
 * and its imports do.
 */
class MainActivity : ReactActivity() {

  override fun getMainComponentName(): String = "LocalServicesApp"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
