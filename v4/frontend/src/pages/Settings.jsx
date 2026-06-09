import { useState, useEffect } from 'react';
import { Save, RotateCcw, Plus, X, Tag, List, Search, Settings2, ChevronDown, ChevronUp, Mail, Globe, Clock, Shield, ToggleLeft, ToggleRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

// Hook untuk responsive detection
function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const listener = (e) => setMatches(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);
  return matches;
}

export default function Settings() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [settings, setSettings] = useState({
    app_name:'', app_description:'', sla_high:'4', sla_medium:'24', sla_low:'72',
    allow_register:'0', maintenance_mode:'0', notif_email:'',
    sqmpest_variants:'', category_variants:'', running_text:'',
  });
  const [sqmpestList,   setSqmpestList]   = useState([]);
  const [categoryList,  setCategoryList]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy,    setBusy]    = useState(false);

  // State untuk accordion sections
  const [expandedSections, setExpandedSections] = useState({
    general: true,
    sla: false,
    categories: false,
    sqmpest: false,
    features: false,
  });

  // State untuk pencarian
  const [sqmpestSearch, setSqmpestSearch] = useState('');
  const [catSearch,     setCatSearch]     = useState('');

  useEffect(() => { fetchSettings(); }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      setSettings(s => ({ ...s, ...data }));
      setSqmpestList((data.sqmpest_variants||'').split(',').map(s=>s.trim()).filter(Boolean));
      const defaultCats = 'Network/Internet,Hardware,Software,Email/Account,Printer,CCTV/Access,Server/Database,Phone/VoIP,Other';
      setCategoryList((data.category_variants||defaultCats).split(',').map(s=>s.trim()).filter(Boolean));
    } catch {} finally { setLoading(false); }
  };

  const addItem = (list, setList, value) => {
    const v = value.trim();
    if (!v || list.includes(v)) return;
    setList(l => [...l, v]);
  };
  const removeItem = (setList, v) => setList(l => l.filter(x => x !== v));
  const set = (k, v) => setSettings(s => ({ ...s, [k]: v }));

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      await api.put('/settings', {
        ...settings,
        sqmpest_variants:  sqmpestList.join(','),
        category_variants: categoryList.join(','),
      });
      toast.success('Settings tersimpan!');
      fetchSettings();
    } catch { toast.error('Gagal menyimpan'); } finally { setBusy(false); }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
      <div className="spinner-lg spinner"/>
    </div>
  );

  // Section Accordion Component
  const Section = ({ id, title, icon: Icon, children }) => {
    const isExpanded = expandedSections[id];
    return (
      <div style={{
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--r-lg)',
        border: '1px solid var(--sep)',
        marginBottom: 12,
        overflow: 'hidden',
      }}>
        <button
          type="button"
          onClick={() => toggleSection(id)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '14px 16px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--label)',
            fontSize: '.875rem',
            fontWeight: 600,
            letterSpacing: '-.01em',
          }}
        >
          <Icon size={16} style={{ color: 'var(--label-2)' }} />
          <span style={{ flex: 1, textAlign: 'left' }}>{title}</span>
          {isExpanded ? <ChevronUp size={16} style={{ color: 'var(--label-3)' }} /> : <ChevronDown size={16} style={{ color: 'var(--label-3)' }} />}
        </button>
        {isExpanded && (
          <div style={{ padding: '0 16px 16px', borderTop: '1px solid var(--sep)' }}>
            <div style={{ paddingTop: 14 }}>
              {children}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Variant Manager Component
  const VariantManager = ({ list, setList, placeholder, search, setSearch }) => {
    const [newValue, setNewValue] = useState('');

    const handleAdd = () => {
      if (newValue.trim()) {
        addItem(list, setList, newValue.trim());
        setNewValue('');
      }
    };

    const filtered = list.filter(item =>
      search === '' || item.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div>
        {/* Search */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'var(--fill-1)',
          borderRadius: 'var(--r-md)',
          padding: '6px 10px',
          marginBottom: 12,
          border: '1px solid var(--sep)',
        }}>
          <Search size={14} style={{ color: 'var(--label-3)' }} />
          <input
            placeholder={`Search items...`}
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              border: 'none',
              background: 'none',
              outline: 'none',
              fontSize: '.78rem',
              width: '100%',
              color: 'var(--label)',
            }}
          />
        </div>

        {/* Items list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12, maxHeight: 200, overflowY: 'auto' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--label-3)', fontSize: '.78rem' }}>
              {search ? 'No matching items' : 'No items yet'}
            </div>
          ) : (
            filtered.map((v) => (
              <div
                key={v}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 12px',
                  background: 'var(--fill-1)',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                }}
              >
                <div style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: 'var(--label)',
                  flexShrink: 0,
                }} />
                <span style={{ flex: 1, fontSize: '.8rem', fontWeight: 500, color: 'var(--label)' }}>{v}</span>
                <button
                  type="button"
                  onClick={() => removeItem(setList, v)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--label-3)',
                    padding: 2,
                    borderRadius: 4,
                    display: 'flex',
                  }}
                >
                  <X size={13}/>
                </button>
              </div>
            ))
          )}
        </div>

        {/* Add new */}
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            style={{
              flex: 1,
              padding: '8px 10px',
              borderRadius: 'var(--r-md)',
              border: '1px solid var(--sep)',
              background: 'var(--bg-secondary)',
              fontSize: '.78rem',
              outline: 'none',
              color: 'var(--label)',
            }}
            placeholder={placeholder}
            value={newValue}
            onChange={e => setNewValue(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
          />
          <button
            type="button"
            onClick={handleAdd}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--r-md)',
              border: '1px solid var(--sep)',
              background: 'var(--bg-secondary)',
              color: 'var(--label)',
              fontSize: '.78rem',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              whiteSpace: 'nowrap',
            }}
          >
            <Plus size={13}/> Add
          </button>
        </div>
      </div>
    );
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: isMobile ? '0 8px' : '0' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: isMobile ? 'flex-start' : 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
        flexDirection: isMobile ? 'column' : 'row',
        gap: isMobile ? 12 : 0,
      }}>
        <div>
          <h2 style={{
            fontSize: isMobile ? '1.2rem' : '1.5rem',
            fontWeight: 700,
            letterSpacing: '-.02em',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            margin: 0,
          }}>
             Settings
          </h2>
          <p style={{ color: 'var(--label-2)', fontSize: '.8rem', margin: '4px 0 0' }}>
            Configure system preferences
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={fetchSettings}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--r-full)',
              border: '1px solid var(--sep)',
              background: 'var(--bg-secondary)',
              color: 'var(--label-2)',
              fontSize: '.78rem',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <RotateCcw size={13}/> Reset
          </button>
          <button
            type="submit"
            onClick={submit}
            disabled={busy}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--r-full)',
              border: 'none',
              background: 'var(--label)',
              color: 'var(--bg-primary)',
              fontSize: '.78rem',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              opacity: busy ? 0.7 : 1,
            }}
          >
            {busy ? <span className="spinner spinner-sm"/> : <Save size={13}/>}
            Save Changes
          </button>
        </div>
      </div>

      <form onSubmit={submit}>
        {/* General Section */}
        <Section id="general" title="General" icon={Globe}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 600, color: 'var(--label-2)', marginBottom: 4 }}>
                Application Name
              </label>
              <input
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                  background: 'var(--bg-secondary)',
                  fontSize: '.82rem',
                  outline: 'none',
                  color: 'var(--label)',
                }}
                value={settings.app_name}
                onChange={e => set('app_name', e.target.value)}
                placeholder="My Application"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 600, color: 'var(--label-2)', marginBottom: 4 }}>
                Description
              </label>
              <textarea
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                  background: 'var(--bg-secondary)',
                  fontSize: '.82rem',
                  outline: 'none',
                  color: 'var(--label)',
                  resize: 'vertical',
                  minHeight: 60,
                }}
                rows={2}
                value={settings.app_description}
                onChange={e => set('app_description', e.target.value)}
                placeholder="Brief description of your application"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 600, color: 'var(--label-2)', marginBottom: 4 }}>
                Dashboard Running Text <span style={{ fontWeight: 400, color: 'var(--label-3)' }}>(optional)</span>
              </label>
              <input
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                  background: 'var(--bg-secondary)',
                  fontSize: '.82rem',
                  outline: 'none',
                  color: 'var(--label)',
                }}
                placeholder="Welcome to IT Helpdesk! Please submit tickets for any issues…"
                value={settings.running_text||''}
                onChange={e => set('running_text', e.target.value)}
              />
              <div style={{ fontSize: '.68rem', color: 'var(--label-3)', marginTop: 4 }}>
                Scrolling text displayed at the top of Dashboard. Leave empty to hide.
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 600, color: 'var(--label-2)', marginBottom: 4 }}>
                <Mail size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                Notification Email
              </label>
              <input
                type="email"
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                  background: 'var(--bg-secondary)',
                  fontSize: '.82rem',
                  outline: 'none',
                  color: 'var(--label)',
                }}
                value={settings.notif_email}
                onChange={e => set('notif_email', e.target.value)}
                placeholder="it@company.com"
              />
            </div>
          </div>
        </Section>

        {/* SLA Section */}
        <Section id="sla" title="SLA Thresholds" icon={Clock}>
          <div style={{
            padding: '10px 14px',
            background: 'var(--fill-1)',
            borderRadius: 'var(--r-md)',
            border: '1px solid var(--sep)',
            marginBottom: 16,
            fontSize: '.75rem',
            color: 'var(--label-2)',
            lineHeight: 1.5,
          }}>
            Response time limits before a ticket is considered SLA breach.
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
            gap: 12,
          }}>
            {[
              { label: 'High Priority', key: 'sla_high', opacity: 1 },
              { label: 'Medium Priority', key: 'sla_medium', opacity: 0.6 },
              { label: 'Low Priority', key: 'sla_low', opacity: 0.35 },
            ].map(({ label, key, opacity }) => (
              <div key={key}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '.72rem',
                  fontWeight: 600,
                  color: 'var(--label-2)',
                  marginBottom: 4,
                }}>
                  <span style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: 'var(--label)',
                    opacity,
                  }} />
                  {label}
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                  background: 'var(--bg-secondary)',
                }}>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={settings[key]}
                    onChange={e => set(key, e.target.value)}
                    style={{
                      width: 60,
                      border: 'none',
                      background: 'none',
                      outline: 'none',
                      fontSize: '.9rem',
                      fontWeight: 600,
                      color: 'var(--label)',
                      textAlign: 'center',
                    }}
                  />
                  <span style={{ fontSize: '.75rem', color: 'var(--label-3)' }}>hours</span>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Categories Section */}
        <Section id="categories" title="Ticket Categories" icon={List}>
          <div style={{
            padding: '10px 14px',
            background: 'var(--fill-1)',
            borderRadius: 'var(--r-md)',
            border: '1px solid var(--sep)',
            marginBottom: 16,
            fontSize: '.75rem',
            color: 'var(--label-2)',
            lineHeight: 1.5,
          }}>
            Categories available when users create new tickets.
          </div>
          <VariantManager
            list={categoryList}
            setList={setCategoryList}
            placeholder="Add new category…"
            search={catSearch}
            setSearch={setCatSearch}
          />
        </Section>

        {/* SQMPEST Section */}
        <Section id="sqmpest" title="SQMPEST Variants" icon={Tag}>
          <div style={{
            padding: '10px 14px',
            background: 'var(--fill-1)',
            borderRadius: 'var(--r-md)',
            border: '1px solid var(--sep)',
            marginBottom: 16,
            fontSize: '.75rem',
            color: 'var(--label-2)',
            lineHeight: 1.5,
          }}>
            SQMPEST variants that admins can select when accepting tickets.
          </div>
          <VariantManager
            list={sqmpestList}
            setList={setSqmpestList}
            placeholder="Add SQMPEST code…"
            search={sqmpestSearch}
            setSearch={setSqmpestSearch}
          />
        </Section>

        {/* Features Section */}
        <Section id="features" title="Features" icon={Shield}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {[
              {
                key: 'allow_register',
                label: 'Allow Self Registration',
                desc: 'New users can register themselves',
              },
              {
                key: 'maintenance_mode',
                label: 'Maintenance Mode',
                desc: 'Show maintenance page to non-admin users',
              },
            ].map(({ key, label, desc }) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 0',
                  borderBottom: '1px solid var(--sep)',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '.82rem', fontWeight: 500, color: 'var(--label)' }}>{label}</div>
                  <div style={{ fontSize: '.7rem', color: 'var(--label-3)', marginTop: 2 }}>{desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => set(key, settings[key] === '1' ? '0' : '1')}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'flex',
                    color: settings[key] === '1' ? 'var(--label)' : 'var(--label-3)',
                    transition: 'color .15s',
                  }}
                >
                  {settings[key] === '1' ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                </button>
              </div>
            ))}
          </div>
        </Section>
      </form>
    </div>
  );
}