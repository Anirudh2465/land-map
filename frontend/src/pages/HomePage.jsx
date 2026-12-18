import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { login, getMe } from '../api/auth'
import { getCountries, getChildren } from '../api/geo'
import Header from '../components/Header'
import { MapPin, ExternalLink } from 'lucide-react'

function formatAcres(val) {
  const num = Number(val || 0)
  return `${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Acres`
}

export default function HomePage() {
  const navigate = useNavigate()
  const { user, setUser, setToken } = useAuth()

  // Inline Login State
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Dashboard Geo Hierarchy State
  const [regionMode, setRegionMode] = useState('INDIA') // 'INDIA' | 'OVERSEAS'
  const [countries, setCountries] = useState([])
  const [indiaNode, setIndiaNode] = useState(null)
  const [selectedOverseasId, setSelectedOverseasId] = useState('')

  const [states, setStates] = useState([])
  const [selectedStateId, setSelectedStateId] = useState('')

  const [districts, setDistricts] = useState([])
  const [selectedDistrictId, setSelectedDistrictId] = useState('')

  const [taluks, setTaluks] = useState([])
  const [selectedTalukId, setSelectedTalukId] = useState('')

  const [villages, setVillages] = useState([])
  const [loadingGeo, setLoadingGeo] = useState(false)

  // Load countries once authenticated
  useEffect(() => {
    if (!user) return
    let cancelled = false
    setLoadingGeo(true)
    getCountries()
      .then((list) => {
        if (cancelled) return
        setCountries(list || [])
        const india = (list || []).find((c) => c.name === 'India')
        setIndiaNode(india || null)
        const overseas = (list || []).filter((c) => c.name !== 'India')
        if (overseas.length > 0) {
          setSelectedOverseasId(overseas[0].id)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingGeo(false)
      })
    return () => { cancelled = true }
  }, [user])

  // Load states under India
  useEffect(() => {
    if (!user || !indiaNode?.id) return
    let cancelled = false
    getChildren(indiaNode.id)
      .then((list) => {
        if (cancelled) return
        setStates(list || [])
        const tn = (list || []).find((s) => s.name === 'Tamil Nadu') || (list || [])[0]
        setSelectedStateId(tn ? tn.id : '')
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [user, indiaNode])

  // Load districts when selectedStateId changes
  useEffect(() => {
    if (!user || !selectedStateId) {
      setDistricts([])
      setSelectedDistrictId('')
      return
    }
    let cancelled = false
    getChildren(selectedStateId)
      .then((list) => {
        if (cancelled) return
        setDistricts(list || [])
        const cbe = (list || []).find((d) => d.name === 'Coimbatore') || (list || [])[0]
        setSelectedDistrictId(cbe ? cbe.id : '')
      })
      .catch(() => {
        if (!cancelled) {
          setDistricts([])
          setSelectedDistrictId('')
        }
      })
    return () => { cancelled = true }
  }, [user, selectedStateId])

  // Load taluks when selectedDistrictId changes
  useEffect(() => {
    if (!user || !selectedDistrictId) {
      setTaluks([])
      setSelectedTalukId('')
      return
    }
    let cancelled = false
    getChildren(selectedDistrictId)
      .then((list) => {
        if (cancelled) return
        setTaluks(list || [])
        const first = (list || [])[0]
        setSelectedTalukId(first ? first.id : '')
      })
      .catch(() => {
        if (!cancelled) {
          setTaluks([])
          setSelectedTalukId('')
        }
      })
    return () => { cancelled = true }
  }, [user, selectedDistrictId])

  // Load all villages when selectedTalukId changes
  useEffect(() => {
    if (!user || !selectedTalukId) {
      setVillages([])
      return
    }
    let cancelled = false
    getChildren(selectedTalukId)
      .then((list) => {
        if (!cancelled) setVillages(list || [])
      })
      .catch(() => {
        if (!cancelled) setVillages([])
      })
    return () => { cancelled = true }
  }, [user, selectedTalukId])

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await login(email, password)
      setToken(data.access_token)
      const me = await getMe()
      setUser(me)
    } catch (err) {
      setError(err.response?.data?.detail || 'Authentication failed. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const selectedState = states.find((s) => s.id === selectedStateId)
  const selectedDistrict = districts.find((d) => d.id === selectedDistrictId)
  const selectedTaluk = taluks.find((t) => t.id === selectedTalukId)
  const overseasCountries = countries.filter((c) => c.name !== 'India')
  const selectedOverseas = overseasCountries.find((c) => c.id === selectedOverseasId)

  return (
    <div className={`home-page-container ${!user ? 'login-mode' : ''}`}>
      {/* Background image layer with blur and darkening */}
      <div className="home-bg-layer" />

      {/* Header */}
      <Header />

      {/* LMW Branded Top Band (Login Page Only) */}
      {!user && (
        <section className="lmw-login-band">
          <div className="lmw-login-band-inner">
            <img
              src="/logo.png"
              alt="LMW Logo"
              className="lmw-login-logo"
            />
            <h1 className="lmw-login-title">
              Lakshmi Machine Works - Land Management System
            </h1>
            <p className="lmw-login-subtitle">
              Spatial Parcel Registry &amp; GIS Analytics Portal
            </p>
          </div>
        </section>
      )}

      {/* Content Area */}
      <div className="home-content-wrapper">
        {user && (
          <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
            <img
              src="/logo.png"
              alt="LMS Logo"
              style={{
                height: '72px',
                width: 'auto',
                marginBottom: '0.65rem',
                filter: 'brightness(0) invert(1) drop-shadow(0 2px 10px rgba(0, 0, 0, 0.5))',
              }}
            />
            <h1 className="home-hero-title">
              Lakshmi Machine Works - Land Management System
            </h1>
            <p className="home-hero-subtitle">
              Spatial Parcel Registry &amp; GIS Analytics Portal
            </p>
          </div>
        )}

        {!user ? (
          /* Mandatory Login Card */
          <div className="glass-login-card">
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <span className="glass-card-badge">Portal Authentication</span>
              <h2 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '0.4rem', color: '#0f172a' }}>
                Sign In to LMS
              </h2>
              <p style={{ color: '#64748b', fontSize: '0.875rem' }}>
                Enter your credentials to access your account.
              </p>
            </div>

            {error && (
              <div className="alert alert-error" style={{ marginBottom: '1.25rem', fontSize: '0.85rem' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleLogin}>
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="glass-input-label" htmlFor="email">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  className="form-input glass-input"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@lms.com"
                  required
                  autoFocus
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="glass-input-label" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  className="form-input glass-input"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <button
                id="btn-login-submit"
                type="submit"
                className="glass-btn-primary"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                disabled={loading}
              >
                {loading ? <span className="spinner" /> : 'Sign In'}
              </button>
            </form>
          </div>
        ) : (
          <div style={{ width: '100%', maxWidth: '880px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Full Dashboard Box */}
            <div className="glass-dashboard-card">
              <div className="dashboard-header-row">
                <div>
                  <span className="glass-card-badge" style={{ marginBottom: '0.35rem' }}>Land Portfolio Dashboard</span>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                    Regional Land Area Summary
                  </h2>
                </div>

                {/* INDIA / Overseas Region Tabs */}
                <div className="dashboard-region-tabs">
                  <button
                    type="button"
                    className={`dashboard-region-tab ${regionMode === 'INDIA' ? 'active' : ''}`}
                    onClick={() => setRegionMode('INDIA')}
                  >
                    <img src="/india-flag.png" alt="India" style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
                    <span>INDIA</span>
                  </button>
                  <button
                    type="button"
                    className={`dashboard-region-tab ${regionMode === 'OVERSEAS' ? 'active' : ''}`}
                    onClick={() => setRegionMode('OVERSEAS')}
                  >
                    <img src="/globe-small.png" alt="Overseas" style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
                    <span>Overseas</span>
                  </button>
                </div>
              </div>

              {loadingGeo ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  <span className="spinner" />
                </div>
              ) : regionMode === 'INDIA' ? (
                <div className="dashboard-rows">
                  {/* State Row */}
                  <div className="dashboard-select-row">
                    <div className="dashboard-select-group">
                      <label className="dashboard-row-label" htmlFor="dash-state">State</label>
                      <select
                        id="dash-state"
                        className="selection-select"
                        value={selectedStateId}
                        onChange={(e) => setSelectedStateId(e.target.value)}
                      >
                        {states.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="dashboard-area-pill">
                      <span className="dashboard-area-caption">State Area</span>
                      <span className="dashboard-area-value">{formatAcres(selectedState?.total_area_acres)}</span>
                    </div>
                  </div>

                  {/* District Row */}
                  <div className="dashboard-select-row">
                    <div className="dashboard-select-group">
                      <label className="dashboard-row-label" htmlFor="dash-district">District</label>
                      <select
                        id="dash-district"
                        className="selection-select"
                        value={selectedDistrictId}
                        onChange={(e) => setSelectedDistrictId(e.target.value)}
                        disabled={districts.length === 0}
                      >
                        {districts.length === 0 ? (
                          <option value="">No districts available</option>
                        ) : (
                          districts.map((d) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                          ))
                        )}
                      </select>
                    </div>
                    <div className="dashboard-area-pill">
                      <span className="dashboard-area-caption">District Area</span>
                      <span className="dashboard-area-value">{formatAcres(selectedDistrict?.total_area_acres)}</span>
                    </div>
                  </div>

                  {/* Taluk Row */}
                  <div className="dashboard-select-row">
                    <div className="dashboard-select-group">
                      <label className="dashboard-row-label" htmlFor="dash-taluk">Taluk</label>
                      <select
                        id="dash-taluk"
                        className="selection-select"
                        value={selectedTalukId}
                        onChange={(e) => setSelectedTalukId(e.target.value)}
                        disabled={taluks.length === 0}
                      >
                        {taluks.length === 0 ? (
                          <option value="">No taluks available</option>
                        ) : (
                          taluks.map((t) => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                          ))
                        )}
                      </select>
                    </div>
                    <div className="dashboard-area-pill">
                      <span className="dashboard-area-caption">Taluk Area</span>
                      <span className="dashboard-area-value">{formatAcres(selectedTaluk?.total_area_acres)}</span>
                    </div>
                  </div>

                  {/* Villages List under Selected Taluk */}
                  <div className="dashboard-villages-box">
                    <div className="dashboard-villages-header">
                      <span>
                        Villages in <strong>{selectedTaluk?.name || 'Selected Taluk'}</strong>
                      </span>
                      <span className="dashboard-villages-count">
                        {villages.length} {villages.length === 1 ? 'village' : 'villages'}
                      </span>
                    </div>

                    {villages.length === 0 ? (
                      <div className="dashboard-villages-empty">
                        No villages mapped under this taluk yet.
                      </div>
                    ) : (
                      <div className="dashboard-villages-list">
                        {villages.map((v) => (
                          <Link
                            key={v.id}
                            to={`/map/${v.id}`}
                            className="dashboard-village-link"
                          >
                            <span className="dashboard-village-name">
                              <MapPin size={15} style={{ color: '#2563eb', flexShrink: 0 }} />
                              <span>{v.name}</span>
                              <ExternalLink size={13} style={{ color: '#94a3b8', flexShrink: 0 }} />
                            </span>
                            <span className="dashboard-village-area">
                              {formatAcres(v.total_area_acres)}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="dashboard-rows">
                  <div className="dashboard-select-row">
                    <div className="dashboard-select-group">
                      <label className="dashboard-row-label" htmlFor="dash-overseas">Country</label>
                      <select
                        id="dash-overseas"
                        className="selection-select"
                        value={selectedOverseasId}
                        onChange={(e) => setSelectedOverseasId(e.target.value)}
                        disabled={overseasCountries.length === 0}
                      >
                        {overseasCountries.length === 0 ? (
                          <option value="">No overseas countries available</option>
                        ) : (
                          overseasCountries.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))
                        )}
                      </select>
                    </div>
                    <div className="dashboard-area-pill">
                      <span className="dashboard-area-caption">Country Area</span>
                      <span className="dashboard-area-value">{formatAcres(selectedOverseas?.total_area_acres)}</span>
                    </div>
                  </div>
                  {selectedOverseas && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Link to={`/map/${selectedOverseas.id}`} className="btn btn-primary btn-sm">
                        Open {selectedOverseas.name} on Map →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Logged In Action Cards */}
            <div className="action-card-grid" style={{ maxWidth: '100%' }}>
              {/* View Land Parcels */}
              <div
                id="btn-view-parcels"
                className="glass-action-card card-view"
                onClick={() => navigate('/map')}
              >
                <div className="action-card-header-row">
                  <div className="action-card-icon-wrapper">
                    <img src="/view.svg" alt="View Map" />
                  </div>
                </div>
                <h2 className="action-card-title">
                  View Land Parcels
                </h2>
                <p className="action-card-desc">
                  Explore GIS boundaries, high-resolution satellite imagery, and underlying legal documents.
                </p>
                <div className="action-card-footer">
                  <span>Access Interactive Map</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </div>
              </div>

              {/* Update Records */}
              <div
                id="btn-update-records"
                className="glass-action-card card-update"
                onClick={() => navigate('/manage')}
              >
                <div className="action-card-header-row">
                  <div className="action-card-icon-wrapper">
                    <img src="/records.svg" alt="Update Records" />
                  </div>
                </div>
                <h2 className="action-card-title">
                  Update Records
                </h2>
                <p className="action-card-desc">
                  Administrative portal to manage parcel records, upload KML geometries, and attach TSLR Sketch/Patta/Deed files.
                </p>
                <div className="action-card-footer">
                  <span>Manage Parcel Database</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
