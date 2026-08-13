package com.telli.stream

import com.facebook.react.common.MapBuilder
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

class StreamViewManager : SimpleViewManager<StreamView>() {

    override fun getName(): String = "StreamView"

    override fun createViewInstance(
        reactContext: ThemedReactContext
    ): StreamView {
        return StreamView(reactContext)
    }

    @ReactProp(name = "rtmpUrl")
    fun setRtmpUrl(view: StreamView, url: String?) {
        if (!url.isNullOrEmpty()) {
            view.setRtmpUrl(url)
        }
    }

    @ReactProp(name = "cameraFacing")
    fun setCameraFacing(view: StreamView, facing: String?) {
        view.setCameraFacing(facing ?: "front")
    }

    @ReactProp(name = "torchEnabled", defaultBoolean = false)
    fun setTorchEnabled(view: StreamView, enabled: Boolean) {
        view.setTorchEnabled(enabled)
    }
    /**
     * Maps each native event name to the "top<EventName>" RN convention,
     * so JS can listen via onCameraError, onConnectionStarted, etc.
     * (RN matches these by stripping "top" prefix when wiring callback props.)
     */
    override fun getExportedCustomDirectEventTypeConstants(): MutableMap<String, Any> {
        val events = MapBuilder.builder<String, Any>()
            .put("onCameraError", MapBuilder.of("registrationName", "onCameraError"))
            .put("onConnectionStarted", MapBuilder.of("registrationName", "onConnectionStarted"))
            .put("onConnectionSuccess", MapBuilder.of("registrationName", "onConnectionSuccess"))
            .put("onConnectionFailed", MapBuilder.of("registrationName", "onConnectionFailed"))
            .put("onNewBitrate", MapBuilder.of("registrationName", "onNewBitrate"))
            .put("onDisconnect", MapBuilder.of("registrationName", "onDisconnect"))
            .put("onAuthError", MapBuilder.of("registrationName", "onAuthError"))
            .put("onAuthSuccess", MapBuilder.of("registrationName", "onAuthSuccess"))
            .build()
        return java.util.HashMap(events)
    }
}