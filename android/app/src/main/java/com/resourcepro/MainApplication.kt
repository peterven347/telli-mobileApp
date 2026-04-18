package com.telli

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost


import com.resourcepro.stream.StreamPackage;
//import com.resourcepro.rtmp.RtmpPackage;
//import com.resourcepro.rtmp.RTMPStreamerPackage;
//import com.resourcepro.nodemedia.NodeMediaPackage

class MainApplication : Application(), ReactApplication {

  // override val reactHost: ReactHost by lazy {
  //   getDefaultReactHost(
  //     context = applicationContext,
  //     packageList = PackageList(this).packages.apply {
  //       add(StreamPackage())
  //     }
  //   )
  // }
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
        applicationContext,
        PackageList(this).packages.apply {
            add(StreamPackage())
        }
    )
}

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}
