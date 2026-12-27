import { SimProvider, useSim } from './store/SimContext'
import Layout from './components/Layout'
import Dashboard from './views/Dashboard'
import Counters from './views/Counters'
import Predict from './views/Predict'
import Alerts from './views/Alerts'
import Analytics from './views/Analytics'
import Admin from './views/Admin'

const SCREENS = {
  dashboard: Dashboard,
  counters: Counters,
  predict: Predict,
  alerts: Alerts,
  analytics: Analytics,
  admin: Admin,
}

function Screen() {
  const { state } = useSim()
  // Students can never land on the admin screen, even from saved data
  const key = state.view === 'admin' && state.role !== 'admin' ? 'dashboard' : state.view
  const View = SCREENS[key] || Dashboard
  return (
    <Layout>
      <View />
    </Layout>
  )
}

export default function App() {
  return (
    <SimProvider>
      <Screen />
    </SimProvider>
  )
}