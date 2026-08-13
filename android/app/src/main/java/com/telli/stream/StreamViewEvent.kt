package com.telli.stream

import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.events.Event

/**
 * Generic event used to forward every StreamView/ConnectChecker callback to JS.
 * eventName must match one of the names declared in
 * StreamViewManager.getExportedCustomDirectEventTypeConstants().
 */
class StreamViewEvent(
    surfaceId: Int,
    viewId: Int,
    private val customEventName: String,
    private val payload: WritableMap
) : Event<StreamViewEvent>(surfaceId, viewId) {

    override fun getEventName(): String = customEventName

    override fun getEventData(): WritableMap = payload
}