import { render } from 'preact'
import { registerSW } from 'virtual:pwa-register'
import { App } from './app'
import { cargarDeDireccion } from './lib/config'
import './styles.css'

cargarDeDireccion()

// actualiza sola: si hay versión nueva, se aplica al volver a abrir
registerSW({ immediate: true, onNeedRefresh() { location.reload() } })

render(<App />, document.getElementById('app')!)
