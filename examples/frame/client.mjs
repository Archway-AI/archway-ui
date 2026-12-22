/* global document, location */
import { createElement as h } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { Example, readOptions } from './app.mjs'

hydrateRoot(
  document.getElementById('root'),
  h(Example, { options: readOptions(new URL(location.href)) })
)
