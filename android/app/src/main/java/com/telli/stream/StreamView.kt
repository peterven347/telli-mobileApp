package com.telli.stream

import android.content.Context
import android.util.AttributeSet
import android.widget.FrameLayout
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.pedro.common.ConnectChecker
import com.pedro.encoder.input.video.CameraHelper
import com.pedro.encoder.input.video.CameraOpenException
import com.pedro.encoder.utils.gl.AspectRatioMode
import com.pedro.library.rtmp.RtmpCamera2
import com.pedro.library.view.OpenGlView

class StreamView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null
) : FrameLayout(context, attrs), ConnectChecker {

    private val openGlView = OpenGlView(context)
    private val rtmpCamera = RtmpCamera2(openGlView, this)

    private var pendingUrl: String? = null
    private var surfaceReady = false

    // Default is front camera
    private var cameraFacing: CameraHelper.Facing = CameraHelper.Facing.FRONT

    // Tracks the URL currently in use so we can resume streaming
    // after a camera switch tears down and rebuilds the pipeline.
    private var activeUrl: String? = null

    init {
        addView(
            openGlView,
            LayoutParams(
                LayoutParams.MATCH_PARENT,
                LayoutParams.MATCH_PARENT
            )
        )

        openGlView.setAspectRatioMode(AspectRatioMode.Fill)

        openGlView.holder.addCallback(object : android.view.SurfaceHolder.Callback {
            override fun surfaceCreated(holder: android.view.SurfaceHolder) {
                surfaceReady = true
                startPreviewInternal()
            }

            override fun surfaceDestroyed(holder: android.view.SurfaceHolder) {
                surfaceReady = false
                stopStream()
                stopPreview()
            }

            override fun surfaceChanged(
                holder: android.view.SurfaceHolder,
                format: Int,
                width: Int,
                height: Int
            ) {
            }
        })
    }

    /* ===== RN event dispatch helper ===== */

    /**
     * Sends an event to JS. eventName must match a name declared in
     * StreamViewManager.getExportedCustomDirectEventTypeConstants(),
     * e.g. "onCameraError", "onConnectionFailed", etc.
     */
    private fun sendEvent(eventName: String, payload: WritableMap = Arguments.createMap()) {
        val reactContext = context as? ThemedReactContext ?: return
        val surfaceId = UIManagerHelper.getSurfaceId(reactContext)
        val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactContext, id) ?: return
        dispatcher.dispatchEvent(StreamViewEvent(surfaceId, id, eventName, payload))
    }

    private fun startPreviewInternal() {
        if (!rtmpCamera.isOnPreview) {
            try {
                rtmpCamera.startPreview(cameraFacing)
            } catch (e: CameraOpenException) {
                e.printStackTrace()
                sendEvent("onCameraError", Arguments.createMap().apply {
                    putString("message", e.message ?: "Failed to open camera")
                })
                return
            }
        }

        pendingUrl?.let {
            startStreamInternal(it)
            pendingUrl = null
        }
    }

    /**
     * Called from RN to set which camera to use ("front" or "back").
     * Safe to call before the surface is ready, or live while
     * previewing/streaming. Uses the library's built-in switchCamera(),
     * which is documented as safe to call anytime, including while
     * actively streaming, and handles the camera teardown/restart
     * sequencing internally.
     */

    fun setRtmpUrl(url: String) {
        if (!surfaceReady || !rtmpCamera.isOnPreview) {
            pendingUrl = url
            return
        }
        startStreamInternal(url)
    }

    fun setCameraFacing(facing: String) {
        val newFacing = if (facing.equals("back", ignoreCase = true)) {
            CameraHelper.Facing.BACK
        } else {
            CameraHelper.Facing.FRONT
        }

        if (newFacing == cameraFacing) return
        cameraFacing = newFacing

        if (!surfaceReady) {
            // Preview hasn't started yet, just remember the choice for later
            return
        }

        if (rtmpCamera.isOnPreview || rtmpCamera.isStreaming) {
            try {
                rtmpCamera.switchCamera()
            } catch (e: Exception) {
                e.printStackTrace()
                sendEvent("onCameraError", Arguments.createMap().apply {
                    putString("message", e.message ?: "Failed to switch camera")
                })
            }
        }
    }

    fun setTorchEnabled(enabled: Boolean) {
        // Front camera has no flash — enableLantern() would throw or silently
        // fail. Guard here so the caller doesn't need to track facing state.
        if (cameraFacing == CameraHelper.Facing.FRONT) {
            sendEvent("onCameraError", Arguments.createMap().apply {
                putString("message", "Torch is not available on the front camera")
            })
            return
        }

        if (!surfaceReady || !rtmpCamera.isOnPreview) return

        try {
            if (enabled) {
                rtmpCamera.enableLantern()
            } else {
                rtmpCamera.disableLantern()
            }
        } catch (e: Exception) {
            e.printStackTrace()
            sendEvent("onCameraError", Arguments.createMap().apply {
                putString("message", e.message ?: "Failed to toggle torch")
            })
        }
    }

    private fun startStreamInternal(url: String) {
        if (rtmpCamera.isStreaming) return

        activeUrl = url
        rtmpCamera.prepareVideo()
        rtmpCamera.prepareAudio()
        rtmpCamera.startStream(url)
    }

    fun stopPreview() {
        if (rtmpCamera.isOnPreview) {
            rtmpCamera.stopPreview()
        }
    }

    fun stopStream() {
        if (rtmpCamera.isStreaming) {
            rtmpCamera.stopStream()
        }
        activeUrl = null
    }

    /* ===== ConnectChecker — all forwarded to JS ===== */

    override fun onConnectionStarted(url: String) {
        sendEvent("onConnectionStarted", Arguments.createMap().apply {
            putString("url", url)
        })
    }

    override fun onConnectionSuccess() {
        sendEvent("onConnectionSuccess")
    }

    override fun onConnectionFailed(reason: String) {
        sendEvent("onConnectionFailed", Arguments.createMap().apply {
            putString("reason", reason)
        })
    }

    override fun onNewBitrate(bitrate: Long) {
        sendEvent("onNewBitrate", Arguments.createMap().apply {
            putDouble("bitrate", bitrate.toDouble())
        })
    }

    override fun onDisconnect() {
        sendEvent("onDisconnect")
    }

    override fun onAuthError() {
        sendEvent("onAuthError")
    }

    override fun onAuthSuccess() {
        sendEvent("onAuthSuccess")
    }
}