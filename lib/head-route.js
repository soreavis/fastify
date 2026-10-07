'use strict'

const toString = Object.prototype.toString

function headRouteOnSendHandler (req, reply, payload, done) {
  // If payload is undefined
  if (payload === undefined) {
    reply.header('content-length', '0')
    done(null, null)
    return
  }

  // node:stream
  if (typeof payload.resume === 'function') {
    payload.on('error', (err) => {
      reply.log.error({ err }, 'Error on Stream found for HEAD route')
    })
    payload.resume()
    done(null, null)
    return
  }

  // node:stream/web
  if (typeof payload.getReader === 'function') {
    cancelWebStream(payload, reply)
    done(null, null)
    return
  }

  // Response: keep its status and headers, drop its body.
  // A used or locked body is passed on, so HEAD fails as GET does.
  if (toString.call(payload) === '[object Response]') {
    if (payload.body !== null && !payload.bodyUsed && !payload.body.locked) {
      cancelWebStream(payload.body, reply)
      payload = new Response(null, payload)
    }
    done(null, payload)
    return
  }

  const size = '' + Buffer.byteLength(payload)

  reply.header('content-length', size)

  done(null, null)
}

function cancelWebStream (stream, reply) {
  stream.cancel('Stream cancelled by HEAD route').catch((err) => {
    reply.log.error({ err }, 'Error on Stream found for HEAD route')
  })
}

function parseHeadOnSendHandlers (onSendHandlers) {
  if (onSendHandlers == null) return headRouteOnSendHandler
  return Array.isArray(onSendHandlers)
    ? [...onSendHandlers, headRouteOnSendHandler]
    : [onSendHandlers, headRouteOnSendHandler]
}

module.exports = {
  parseHeadOnSendHandlers
}
