import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Trash2, MapPin, BarChart3, Bell, Settings, RefreshCw,
  AlertTriangle, CheckCircle, TrendingUp, Leaf, Zap, Users,
  ChevronUp, ChevronDown, Activity
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import L from 'leaflet'

// Fix default marker icons for Leaflet in Vite/webpack
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// ─── Data ───────────────────────────────────────────────────────────────────

const BINS = [
  { id: 'BIN-001', name: 'City Hall Plaza', fill: 87, lat: 28.6139, lng: 77.209, zone: 'Central', lastUpdate: '2 min ago', type: 'General' },
  { id: 'BIN-002', name: 'Connaught Place', fill: 62, lat: 28.6315, lng: 77.2167, zone: 'Central', lastUpdate: '5 min ago', type: 'Recyclable' },
  { id: 'BIN-003', name: 'India Gate', fill: 34, lat: 28.6129, lng: 77.2295, zone: 'East', lastUpdate: '1 min ago', type: 'Organic' },
  { id: 'BIN-004', name: 'Lodi Garden', fill: 95, lat: 28.5908, lng: 77.2207, zone: 'South', lastUpdate: '8 min ago', type: 'General' },
  { id: 'BIN-005', name: 'Nehru Place', fill: 21, lat: 28.5491, lng: 77.2536, zone: 'South', lastUpdate: '3 min ago', type: 'Recyclable' },
  { id: 'BIN-006', name: 'Karol Bagh', fill: 71, lat: 28.6519, lng: 77.1909, zone: 'West', lastUpdate: '6 min ago', type: 'Organic' },
]

const HOURLY_DATA = [
  { time: '00:00', fill: 12, collections: 0 },
  { time: '03:00', fill: 18, collections: 1 },
  { time: '06:00', fill: 35, collections: 0 },
  { time: '09:00', fill: 58, collections: 0 },
  { time: '12:00', fill: 74, collections: 1 },
  { time: '15:00', fill: 61, collections: 0 },
  { time: '18:00', fill: 82, collections: 0 },
  { time: '21:00', fill: 53, collections: 1 },
  { time: 'Now',   fill: 67, collections: 0 },
]

const WEEKLY_DATA = [
  { day: 'Mon', general: 42, recyclable: 28, organic: 18 },
  { day: 'Tue', general: 55, recyclable: 31, organic: 22 },
  { day: 'Wed', general: 38, recyclable: 25, organic: 15 },
  { day: 'Thu', general: 67, recyclable: 40, organic: 30 },
  { day: 'Fri', general: 72, recyclable: 44, organic: 35 },
  { day: 'Sat', general: 48, recyclable: 36, organic: 24 },
  { day: 'Sun', general: 33, recyclable: 22, organic: 14 },
]

const WASTE_TYPES = [
  { name: 'General', value: 45, color: '#6b7280' },
  { name: 'Recyclable', value: 30, color: '#22c55e' },
  { name: 'Organic', value: 25, color: '#f59e0b' },
]

const ALERTS = [
  { id: 1, bin: 'BIN-004', msg: 'Critical — 95% full', level: 'critical', time: '8 min ago' },
  { id: 2, bin: 'BIN-001', msg: 'High — 87% full', level: 'warning', time: '2 min ago' },
  { id: 3, bin: 'BIN-006', msg: 'Moderate — 71% full', level: 'info', time: '6 min ago' },
]

// ─── Helpers ────────────────────────────────────────────────────────────────

function fillColor(fill) {
  if (fill >= 90) return '#ef4444'
  if (fill >= 70) return '#f97316'
  if (fill >= 50) return '#eab308'
  return '#22c55e'
}

function fillLabel(fill) {
  if (fill >= 90) return 'Critical'
  if (fill >= 70) return 'High'
  if (fill >= 50) return 'Moderate'
  return 'Good'
}

function binIcon(fill) {
  const color = fillColor(fill)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">
    <circle cx="14" cy="14" r="12" fill="${color}" stroke="white" stroke-width="2"/>
    <text x="14" y="19" text-anchor="middle" fill="white" font-size="10" font-weight="bold" font-family="sans-serif">${fill}%</text>
    <polygon points="14,36 8,26 20,26" fill="${color}"/>
  </svg>`
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    popupAnchor: [0, -36],
  })
}

// ─── Components ─────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub, color, trend }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: 'white',
        borderRadius: 16,
        padding: '20px 24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        border: '1px solid #f3f4f6',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: color + '18',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={20} color={color} />
        </div>
        {trend != null && (
          <span style={{
            display: 'flex', alignItems: 'center', gap: 3,
            fontSize: 12, fontWeight: 600,
            color: trend >= 0 ? '#16a34a' : '#ef4444',
          }}>
            {trend >= 0 ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <div style={{ fontSize: 26, fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>{value}</div>
        <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{label}</div>
        {sub && <div style={{ fontSize: 12, color: color, fontWeight: 500, marginTop: 4 }}>{sub}</div>}
      </div>
    </motion.div>
  )
}

function FillBar({ fill }) {
  const color = fillColor(fill)
  return (
    <div style={{ width: '100%' }}>
      <div style={{
        height: 8, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden',
      }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${fill}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{ height: '100%', background: color, borderRadius: 4 }}
        />
      </div>
    </div>
  )
}

function BinCard({ bin, onClick, selected }) {
  const color = fillColor(bin.fill)
  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => onClick(bin)}
      style={{
        background: selected ? '#f0fdf4' : 'white',
        border: selected ? '1.5px solid #22c55e' : '1px solid #f3f4f6',
        borderRadius: 12,
        padding: '14px 16px',
        cursor: 'pointer',
        boxShadow: selected ? '0 0 0 3px #dcfce7' : '0 1px 3px rgba(0,0,0,0.05)',
        transition: 'border 0.15s, background 0.15s',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Trash2 size={15} color={color} />
          <span style={{ fontWeight: 600, fontSize: 13, color: '#111827' }}>{bin.name}</span>
        </div>
        <span style={{
          fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
          background: color + '18', color,
        }}>
          {fillLabel(bin.fill)}
        </span>
      </div>
      <FillBar fill={bin.fill} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11, color: '#9ca3af' }}>
        <span>{bin.id} · {bin.type}</span>
        <span>{bin.fill}% · {bin.lastUpdate}</span>
      </div>
    </motion.div>
  )
}

function AlertItem({ alert }) {
  const colors = { critical: '#ef4444', warning: '#f97316', info: '#3b82f6' }
  const icons = { critical: AlertTriangle, warning: AlertTriangle, info: Activity }
  const Icon = icons[alert.level]
  const color = colors[alert.level]
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      style={{
        display: 'flex', alignItems: 'flex-start', gap: 10,
        padding: '10px 0',
        borderBottom: '1px solid #f3f4f6',
      }}
    >
      <div style={{
        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
        background: color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon size={15} color={color} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{alert.bin}</div>
        <div style={{ fontSize: 12, color: '#6b7280', marginTop: 1 }}>{alert.msg}</div>
      </div>
      <span style={{ fontSize: 11, color: '#9ca3af', flexShrink: 0 }}>{alert.time}</span>
    </motion.div>
  )
}

const NAV_ITEMS = [
  { id: 'dashboard', icon: BarChart3, label: 'Dashboard' },
  { id: 'map', icon: MapPin, label: 'Map View' },
  { id: 'analytics', icon: TrendingUp, label: 'Analytics' },
  { id: 'alerts', icon: Bell, label: 'Alerts' },
]

// ─── Views ──────────────────────────────────────────────────────────────────

function DashboardView({ bins, onSelectBin, selectedBin }) {
  const critical = bins.filter(b => b.fill >= 90).length
  const high     = bins.filter(b => b.fill >= 70 && b.fill < 90).length
  const avgFill  = Math.round(bins.reduce((s, b) => s + b.fill, 0) / bins.length)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <StatCard icon={Trash2}        label="Total Bins"       value={bins.length}   color="#22c55e" trend={2} />
        <StatCard icon={AlertTriangle} label="Critical Alerts"  value={critical}      color="#ef4444" sub={critical > 0 ? 'Needs immediate pickup' : 'All clear'} />
        <StatCard icon={Activity}      label="Average Fill"     value={`${avgFill}%`} color="#3b82f6" trend={-5} />
        <StatCard icon={Leaf}          label="CO₂ Saved Today"  value="142 kg"        color="#16a34a" trend={8} />
      </div>

      {/* Bins + Alerts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
        {/* Bin list */}
        <div style={{
          background: 'white', borderRadius: 16, padding: 20,
          boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Bin Status</h2>
            <span style={{ fontSize: 12, color: '#9ca3af' }}>Live · Updates every 2s</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {bins.map(bin => (
              <BinCard key={bin.id} bin={bin} onClick={onSelectBin} selected={selectedBin?.id === bin.id} />
            ))}
          </div>
        </div>

        {/* Alerts */}
        <div style={{
          background: 'white', borderRadius: 16, padding: 20,
          boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
          display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Active Alerts</h2>
            <span style={{
              background: '#fee2e2', color: '#ef4444',
              fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
            }}>{ALERTS.length}</span>
          </div>
          {ALERTS.map(a => <AlertItem key={a.id} alert={a} />)}

          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 12 }}>Waste Composition</div>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={WASTE_TYPES} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" strokeWidth={2}>
                  {WASTE_TYPES.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Legend iconSize={10} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Hourly trend */}
      <div style={{
        background: 'white', borderRadius: 16, padding: 20,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
      }}>
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Today's Fill Trend</h2>
          <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>Average fill level across all bins</p>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={HOURLY_DATA} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="fillGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} domain={[0, 100]} />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }}
              formatter={(v) => [`${v}%`, 'Avg Fill']}
            />
            <Area type="monotone" dataKey="fill" stroke="#22c55e" strokeWidth={2} fill="url(#fillGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function MapView({ bins }) {
  const center = [28.6139, 77.209]
  return (
    <div style={{
      background: 'white', borderRadius: 16, padding: 20,
      boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
      height: 'calc(100vh - 200px)',
    }}>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Live Bin Map</h2>
          <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>New Delhi · {bins.length} bins tracked</p>
        </div>
        <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#6b7280' }}>
          {[['#22c55e','Good'],['#eab308','Moderate'],['#f97316','High'],['#ef4444','Critical']].map(([c, l]) => (
            <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: c, display: 'inline-block' }} />
              {l}
            </span>
          ))}
        </div>
      </div>
      <div style={{ height: 'calc(100% - 60px)' }}>
        <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%', borderRadius: 12 }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {bins.map(bin => (
            <Marker key={bin.id} position={[bin.lat, bin.lng]} icon={binIcon(bin.fill)}>
              <Popup>
                <div style={{ minWidth: 160 }}>
                  <strong>{bin.name}</strong>
                  <div style={{ marginTop: 6, fontSize: 12, color: '#6b7280' }}>
                    <div>ID: {bin.id}</div>
                    <div>Type: {bin.type}</div>
                    <div>Fill: <strong style={{ color: fillColor(bin.fill) }}>{bin.fill}%</strong></div>
                    <div>Zone: {bin.zone}</div>
                    <div>Updated: {bin.lastUpdate}</div>
                  </div>
                </div>
              </Popup>
              {bin.fill >= 85 && (
                <Circle
                  center={[bin.lat, bin.lng]}
                  radius={200}
                  color={fillColor(bin.fill)}
                  fillColor={fillColor(bin.fill)}
                  fillOpacity={0.1}
                  weight={1}
                />
              )}
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  )
}

function AnalyticsView() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{
        background: 'white', borderRadius: 16, padding: 20,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
      }}>
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>Weekly Collection by Type</h2>
          <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>Waste collected in tonnes per day</p>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={WEEKLY_DATA} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="general"    fill="#6b7280" radius={[4,4,0,0]} name="General" />
            <Bar dataKey="recyclable" fill="#22c55e" radius={[4,4,0,0]} name="Recyclable" />
            <Bar dataKey="organic"    fill="#f59e0b" radius={[4,4,0,0]} name="Organic" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {[
          { label: 'Total Collections This Week', value: '42', unit: 'trips', icon: Trash2, color: '#22c55e', change: '+12%' },
          { label: 'Recycling Rate',               value: '67',  unit: '%',    icon: Leaf,   color: '#16a34a', change: '+3%' },
          { label: 'Avg Response Time',             value: '18',  unit: 'min',  icon: Zap,    color: '#3b82f6', change: '-8%' },
          { label: 'Citizens Served',               value: '24k', unit: '',     icon: Users,  color: '#8b5cf6', change: '+5%' },
        ].map(item => (
          <motion.div key={item.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: 'white', borderRadius: 16, padding: 20,
              boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
              display: 'flex', alignItems: 'center', gap: 16,
            }}
          >
            <div style={{
              width: 48, height: 48, borderRadius: 12, flexShrink: 0,
              background: item.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <item.icon size={22} color={item.color} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>{item.value}</span>
                {item.unit && <span style={{ fontSize: 13, color: '#9ca3af' }}>{item.unit}</span>}
              </div>
              <div style={{ fontSize: 12, color: '#6b7280' }}>{item.label}</div>
              <div style={{ fontSize: 11, color: item.change.startsWith('+') ? '#16a34a' : '#ef4444', fontWeight: 600, marginTop: 2 }}>
                {item.change} vs last week
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function AlertsView() {
  const allAlerts = [
    ...ALERTS,
    { id: 4, bin: 'BIN-002', msg: 'Scheduled collection due', level: 'info', time: '15 min ago' },
    { id: 5, bin: 'BIN-003', msg: 'Sensor battery low (15%)', level: 'warning', time: '32 min ago' },
    { id: 6, bin: 'BIN-005', msg: 'Collection completed', level: 'success', time: '1 hr ago' },
  ]
  const levelStyle = {
    critical: { bg: '#fee2e2', color: '#ef4444', label: 'Critical' },
    warning:  { bg: '#fef3c7', color: '#f59e0b', label: 'Warning' },
    info:     { bg: '#dbeafe', color: '#3b82f6', label: 'Info' },
    success:  { bg: '#dcfce7', color: '#16a34a', label: 'Resolved' },
  }
  return (
    <div style={{
      background: 'white', borderRadius: 16, padding: 20,
      boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
    }}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>All Alerts</h2>
        <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>Last 24 hours</p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {allAlerts.map(a => {
          const s = levelStyle[a.level]
          const Icon = a.level === 'success' ? CheckCircle : AlertTriangle
          return (
            <motion.div key={a.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              style={{
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '14px 16px', borderRadius: 12,
                background: s.bg + '60', border: `1px solid ${s.bg}`,
              }}
            >
              <Icon size={18} color={s.color} />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 13, color: '#111827' }}>{a.bin}</span>
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '1px 7px', borderRadius: 20,
                    background: s.color + '20', color: s.color,
                  }}>{s.label}</span>
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{a.msg}</div>
              </div>
              <span style={{ fontSize: 11, color: '#9ca3af' }}>{a.time}</span>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Main App ────────────────────────────────────────────────────────────────

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedBin, setSelectedBin] = useState(null)
  const [bins, setBins] = useState(BINS)
  const [lastRefresh, setLastRefresh] = useState(new Date())

  // Simulate live updates
  useEffect(() => {
    const id = setInterval(() => {
      setBins(prev => prev.map(b => ({
        ...b,
        fill: Math.min(100, Math.max(0, b.fill + (Math.random() * 4 - 1.5)  | 0)),
        lastUpdate: 'just now',
      })))
      setLastRefresh(new Date())
    }, 8000)
    return () => clearInterval(id)
  }, [])

  const criticalCount = bins.filter(b => b.fill >= 90).length

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        background: 'white',
        borderBottom: '1px solid #f3f4f6',
        padding: '0 24px',
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, #22c55e, #16a34a)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Leaf size={18} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: '#111827', letterSpacing: '-0.3px' }}>EcoTrack AI</div>
            <div style={{ fontSize: 10, color: '#9ca3af', marginTop: -1 }}>Smart Waste Management</div>
          </div>
        </div>

        <nav style={{ display: 'flex', gap: 4 }}>
          {NAV_ITEMS.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: 500,
                background: activeTab === item.id ? '#f0fdf4' : 'transparent',
                color: activeTab === item.id ? '#16a34a' : '#6b7280',
                transition: 'all 0.15s',
              }}
            >
              <item.icon size={15} />
              {item.label}
              {item.id === 'alerts' && criticalCount > 0 && (
                <span style={{
                  background: '#ef4444', color: 'white',
                  fontSize: 10, fontWeight: 700, minWidth: 17, height: 17,
                  borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px',
                }}>{criticalCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#9ca3af' }}>
            <RefreshCw size={12} />
            {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 5,
            background: '#dcfce7', padding: '4px 10px', borderRadius: 20,
            fontSize: 11, fontWeight: 600, color: '#16a34a',
          }}>
            <span style={{ width: 6, height: 6, background: '#22c55e', borderRadius: '50%', display: 'inline-block' }} />
            Live
          </div>
        </div>
      </header>

      {/* Main content */}
      <main style={{ flex: 1, padding: '24px', maxWidth: 1280, margin: '0 auto', width: '100%' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'dashboard'  && <DashboardView bins={bins} onSelectBin={setSelectedBin} selectedBin={selectedBin} />}
            {activeTab === 'map'        && <MapView bins={bins} />}
            {activeTab === 'analytics'  && <AnalyticsView />}
            {activeTab === 'alerts'     && <AlertsView />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid #f3f4f6', background: 'white',
        padding: '12px 24px', textAlign: 'center',
        fontSize: 11, color: '#9ca3af',
      }}>
        EcoTrack AI · Smart Waste Management System · {new Date().getFullYear()}
      </footer>
    </div>
  )
}
