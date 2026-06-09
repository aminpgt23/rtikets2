import { useState, useEffect, useCallback, useRef } from "react";
import {
  Wrench,
  AlertTriangle,
  Monitor,
  Calendar,
  Users,
  BarChart2,
  Download,
  Plus,
  X,
  Check,
  Search,
  Edit,
  Trash2,
  Eye,
  Lock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Filter,
  Save,
  Camera,
  FileText,
  Clock,
  MapPin,
  User,
  ChevronDown,
  Image,
  AlertCircle,
  Activity,
  Shield,
  MoreVertical,
  List,
  Layout,
  GitBranch,
  Grid,
  TrendingUp,
  Settings,
  CheckCircle,
  Circle,
  PlayCircle,
  XCircle,
  ZoomIn,
  CalendarDays,
  Users2,
  ArrowUpCircle,
  ArrowDownCircle,
  MinusCircle,
  HardDrive,
  Cpu,
  Server,
  PenTool,
  MonitorIcon,
  ClipboardList,
  Package,
  Layers,
  BarChart,
  PieChart,
  Tag,
  RotateCcw,
  Inbox,
  Mail,
  Bell,
  Star,
  Archive,
} from "lucide-react";
import toast from "react-hot-toast";

const API = "https://amynt.my.id/api";
const token = () => localStorage.getItem("token") || "";

async function api(method, path, body, isFormData = false) {
  const opts = {
    method,
    headers: isFormData
      ? { Authorization: `Bearer ${token()}` }
      : {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token()}`,
        },
  };
  if (body) opts.body = isFormData ? body : JSON.stringify(body);
  const r = await fetch(API + path, opts);
  const data = await r.json();
  if (!r.ok) throw new Error(data.message || "Error");
  return data;
}

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
const fmtDateTime = (d) => (d ? new Date(d).toLocaleString("id-ID") : "—");
const today = () => new Date().toISOString().slice(0, 10);

// ─── Hook for responsive ─────────────────────────────────────────
function useMediaQuery(query) {
  const [matches, setMatches] = useState(
    () => window.matchMedia(query).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    const listener = (e) => setMatches(e.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [query]);
  return matches;
}

// ─── Theme tick ──────────────────────────────────────────────────
function useThemeTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const ob = new MutationObserver(() => setTick((v) => v + 1));
    ob.observe(document.documentElement, { attributes: true });
    return () => ob.disconnect();
  }, []);
  return tick;
}

// ─── Chip / Badge ─────────────────────────────────────────────────
const Chip = ({ bg, text, border, icon: Icon, children, size = "sm" }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
      background: bg || "var(--fill-1)",
      color: text || "var(--label)",
      border: `1px solid ${border || "var(--sep)"}`,
      borderRadius: "var(--r-full)",
      padding: size === "xs" ? "1px 7px" : "2px 9px",
      fontSize: size === "xs" ? 10 : 11,
      fontWeight: 600,
      whiteSpace: "nowrap",
      lineHeight: 1.6,
    }}
  >
    {Icon && <Icon size={9} />}
    {children}
  </span>
);

// ─── Status/Priority ─────────────────────────────────────────────
const STATUS = {
  done: {
    bg: "var(--fill-green)",
    text: "var(--ios-green)",
    border: "var(--sep)",
    label: "Selesai",
    icon: CheckCircle,
  },
  in_progress: {
    bg: "var(--fill-blue)",
    text: "var(--ios-blue)",
    border: "var(--sep)",
    label: "Progress",
    icon: PlayCircle,
  },
  pending: {
    bg: "var(--fill-yellow)",
    text: "var(--ios-yellow)",
    border: "var(--sep)",
    label: "Pending",
    icon: Circle,
  },
  scheduled: {
    bg: "var(--fill-1)",
    text: "var(--label-2)",
    border: "var(--sep)",
    label: "Terjadwal",
    icon: Calendar,
  },
  cancelled: {
    bg: "var(--fill-red)",
    text: "var(--ios-red)",
    border: "var(--sep)",
    label: "Batal",
    icon: XCircle,
  },
};

const PRIORITY = {
  high: {
    bg: "var(--fill-red)",
    text: "var(--ios-red)",
    border: "var(--sep)",
    label: "Tinggi",
    opacity: 1,
  },
  medium: {
    bg: "var(--fill-yellow)",
    text: "var(--ios-yellow)",
    border: "var(--sep)",
    label: "Sedang",
    opacity: 0.7,
  },
  low: {
    bg: "var(--fill-1)",
    text: "var(--label-3)",
    border: "var(--sep)",
    label: "Rendah",
    opacity: 0.4,
  },
};

const ROLE = {
  admin: {
    bg: "var(--fill-red)",
    text: "var(--ios-red)",
    border: "var(--sep)",
  },
  editor: {
    bg: "var(--fill-blue)",
    text: "var(--ios-blue)",
    border: "var(--sep)",
  },
  viewer: { bg: "var(--fill-1)", text: "var(--label-3)", border: "var(--sep)" },
  "4g3s": { bg: "var(--fill-1)", text: "var(--label-2)", border: "var(--sep)" },
};

const StatusChip = ({ s, size }) => {
  const c = STATUS[s] || STATUS.pending;
  return (
    <Chip bg={c.bg} text={c.text} border={c.border} icon={c.icon} size={size}>
      {c.label}
    </Chip>
  );
};

const PriorityChip = ({ p, size }) => {
  const c = PRIORITY[p] || PRIORITY.low;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        fontSize: size === "xs" ? 10 : 11,
        fontWeight: 600,
        color: c.text,
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: c.text,
          opacity: c.opacity,
        }}
      />
      {c.label}
    </span>
  );
};

const TypeChip = ({ t }) => (
  <Chip
    bg={t === "maintenance" ? "var(--fill-blue)" : "var(--fill-1)"}
    text={t === "maintenance" ? "var(--ios-blue)" : "var(--label-2)"}
    border="var(--sep)"
    icon={t === "maintenance" ? Wrench : AlertTriangle}
    size="xs"
  >
    {t === "maintenance" ? "Maintenance" : "Handling"}
  </Chip>
);

const RoleChip = ({ r }) => {
  const c = ROLE[r] || ROLE.viewer;
  return (
    <Chip bg={c.bg} text={c.text} border={c.border} icon={Shield} size="xs">
      {r}
    </Chip>
  );
};

// ─── Card ─────────────────────────────────────────────────────────
const Card = ({ children, style, onClick, hover = true }) => {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => hover && setHov(true)}
      onMouseLeave={() => hover && setHov(false)}
      style={{
        background: "var(--bg-secondary)",
        borderRadius: "var(--r-lg)",
        border: `1px solid var(--sep)`,
        transition: "box-shadow .15s, transform .15s",
        boxShadow: hov && onClick ? "var(--shadow-md)" : "var(--shadow-xs)",
        cursor: onClick ? "pointer" : "default",
        transform: hov && onClick ? "translateY(-1px)" : "none",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// ─── Modal ────────────────────────────────────────────────────────
const Modal = ({ open, onClose, title, children, size = "md", icon: Icon }) => {
  if (!open) return null;
  const w = { sm: 400, md: 560, lg: 740, xl: 920 }[size] || 560;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 12,
        backdropFilter: "blur(6px)",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "var(--bg-secondary)",
          borderRadius: "var(--r-xl)",
          width: "100%",
          maxWidth: `min(${w}px, 100vw - 24px)`,
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          border: "1px solid var(--sep)",
          boxShadow: "var(--shadow-xl)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "14px 16px",
            borderBottom: "1px solid var(--sep)",
            flexShrink: 0,
          }}
        >
          {Icon && (
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: "var(--fill-1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon size={16} style={{ color: "var(--label)" }} />
            </div>
          )}
          <h3
            style={{
              margin: 0,
              fontWeight: 700,
              fontSize: "0.9rem",
              color: "var(--label)",
              flex: 1,
            }}
          >
            {title}
          </h3>
          <button
            onClick={onClose}
            style={{
              border: "none",
              background: "var(--fill-2)",
              borderRadius: 8,
              width: 28,
              height: 28,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--label-2)",
            }}
          >
            <X size={14} />
          </button>
        </div>
        <div
          style={{
            overflowY: "auto",
            padding: "16px",
            flex: 1,
            color: "var(--label)",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

// ─── Form Fields ──────────────────────────────────────────────────
const Field = ({ label, error, required, hint, children }) => (
  <div style={{ marginBottom: 12 }}>
    {label && (
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 4,
          marginBottom: 4,
        }}
      >
        <label
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: "var(--label-2)",
            textTransform: "uppercase",
            letterSpacing: ".5px",
          }}
        >
          {label}
        </label>
        {required && (
          <span style={{ color: "var(--ios-red)", fontSize: 11 }}>*</span>
        )}
        {hint && (
          <span
            style={{
              fontSize: 10,
              color: "var(--label-3)",
              fontWeight: 400,
              textTransform: "none",
              letterSpacing: 0,
            }}
          >
            — {hint}
          </span>
        )}
      </div>
    )}
    {children}
    {error && (
      <p style={{ color: "var(--ios-red)", fontSize: 10, margin: "3px 0 0" }}>
        {error}
      </p>
    )}
  </div>
);

const inputBase = () => ({
  width: "100%",
  border: "1.5px solid var(--sep)",
  borderRadius: "var(--r-md)",
  padding: "7px 10px",
  fontSize: 13,
  outline: "none",
  boxSizing: "border-box",
  background: "var(--bg-secondary)",
  color: "var(--label)",
  transition: "border-color .15s",
});

const Inp = ({ label, error, required, hint, ...p }) => (
  <Field label={label} error={error} required={required} hint={hint}>
    <input style={inputBase()} {...p} />
  </Field>
);

const Sel = ({ label, required, children, ...p }) => (
  <Field label={label} required={required}>
    <select style={inputBase()} {...p}>
      {children}
    </select>
  </Field>
);

const Txt = ({ label, ...p }) => (
  <Field label={label}>
    <textarea
      style={{ ...inputBase(), resize: "vertical", minHeight: 60 }}
      rows={3}
      {...p}
    />
  </Field>
);

// ─── Button ───────────────────────────────────────────────────────
const Btn = ({
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  loading,
  style,
  ...p
}) => {
  const V = {
    primary: {
      background: "var(--label)",
      color: "var(--bg-primary)",
      border: "none",
    },
    secondary: {
      background: "var(--fill-1)",
      color: "var(--label-2)",
      border: "1px solid var(--sep)",
    },
    danger: {
      background: "var(--fill-red)",
      color: "var(--ios-red)",
      border: "1px solid var(--sep)",
    },
    ghost: {
      background: "transparent",
      color: "var(--label-3)",
      border: "none",
    },
    success: {
      background: "var(--fill-green)",
      color: "var(--ios-green)",
      border: "1px solid var(--sep)",
    },
  };
  const S = { xs: "4px 8px", sm: "6px 12px", md: "8px 14px", lg: "10px 18px" };
  const F = { xs: 11, sm: 12, md: 13, lg: 14 };
  return (
    <button
      style={{
        ...V[variant],
        padding: S[size],
        borderRadius: "var(--r-md)",
        fontSize: F[size],
        fontWeight: 600,
        cursor: p.disabled ? "not-allowed" : "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        opacity: p.disabled ? 0.5 : 1,
        transition: "all .15s",
        whiteSpace: "nowrap",
        lineHeight: 1.3,
        ...style,
      }}
      {...p}
    >
      {loading ? (
        <span
          style={{
            width: 11,
            height: 11,
            border: "2px solid currentColor",
            borderTopColor: "transparent",
            borderRadius: "50%",
            animation: "spin .6s linear infinite",
            display: "inline-block",
          }}
        />
      ) : (
        Icon && <Icon size={F[size] - 1} />
      )}
      {children}
    </button>
  );
};

// ─── Segmented Control ────────────────────────────────────────────
const Seg = ({ value, onChange, options }) => (
  <div
    style={{
      display: "flex",
      background: "var(--fill-1)",
      borderRadius: "var(--r-lg)",
      padding: 3,
      gap: 2,
      border: "1px solid var(--sep)",
    }}
  >
    {options.map(({ value: v, label, icon: Icon }) => (
      <button
        key={v}
        onClick={() => onChange(v)}
        style={{
          border: "none",
          borderRadius: "var(--r-md)",
          padding: "5px 10px",
          cursor: "pointer",
          background: value === v ? "var(--bg-secondary)" : "transparent",
          color: value === v ? "var(--label)" : "var(--label-3)",
          fontSize: 11,
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          gap: 4,
          transition: "all .15s",
          boxShadow: value === v ? "var(--shadow-xs)" : "none",
        }}
      >
        {Icon && <Icon size={11} />}
        {label}
      </button>
    ))}
  </div>
);

// ─── Empty / Spinner ──────────────────────────────────────────────
const Empty = ({ text = "Belum ada data", icon: Icon = Layers }) => (
  <div
    style={{
      textAlign: "center",
      padding: "40px 20px",
      color: "var(--label-3)",
    }}
  >
    <div
      style={{
        width: 48,
        height: 48,
        borderRadius: 12,
        background: "var(--fill-1)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        margin: "0 auto 12px",
      }}
    >
      <Icon size={22} style={{ color: "var(--label-3)" }} />
    </div>
    <p style={{ margin: 0, fontSize: 13, fontWeight: 500 }}>{text}</p>
  </div>
);

const Spinner = () => (
  <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
    <div
      style={{
        width: 24,
        height: 24,
        border: "2.5px solid var(--fill-2)",
        borderTopColor: "var(--label)",
        borderRadius: "50%",
        animation: "spin .7s linear infinite",
      }}
    />
  </div>
);

// ─── Photo Gallery ────────────────────────────────────────────────
const PhotoGallery = ({ photos, onClose }) => {
  const [idx, setIdx] = useState(0);
  if (!photos?.length) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.92)",
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ position: "relative", maxWidth: "90vw", maxHeight: "85vh" }}
      >
        <img
          src={API + photos[idx].url}
          alt=""
          style={{
            maxWidth: "90vw",
            maxHeight: "80vh",
            borderRadius: 12,
            objectFit: "contain",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -36,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            gap: 6,
          }}
        >
          {photos.map((_, i) => (
            <div
              key={i}
              onClick={() => setIdx(i)}
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: i === idx ? "#fff" : "rgba(255,255,255,.35)",
                cursor: "pointer",
              }}
            />
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <button
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              style={{
                position: "absolute",
                left: -44,
                top: "50%",
                transform: "translateY(-50%)",
                background: "rgba(255,255,255,.15)",
                border: "none",
                borderRadius: "50%",
                width: 36,
                height: 36,
                color: "#fff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => setIdx((i) => Math.min(photos.length - 1, i + 1))}
              style={{
                position: "absolute",
                right: -44,
                top: "50%",
                transform: "translateY(-50%)",
                background: "rgba(255,255,255,.15)",
                border: "none",
                borderRadius: "50%",
                width: 36,
                height: 36,
                color: "#fff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: -14,
            right: -14,
            background: "rgba(255,255,255,.15)",
            border: "none",
            borderRadius: "50%",
            width: 30,
            height: 30,
            color: "#fff",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

// ─── Confirm Dialog ───────────────────────────────────────────────
const Confirm = ({ open, title, msg, onOk, onCancel, danger }) => {
  if (!open) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.5)",
        zIndex: 1100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 12,
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        style={{
          background: "var(--bg-secondary)",
          borderRadius: "var(--r-xl)",
          padding: 24,
          maxWidth: 320,
          width: "100%",
          border: "1px solid var(--sep)",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: danger ? "var(--fill-red)" : "var(--fill-1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 14px",
          }}
        >
          {danger ? (
            <Trash2 size={22} style={{ color: "var(--ios-red)" }} />
          ) : (
            <AlertCircle size={22} style={{ color: "var(--label)" }} />
          )}
        </div>
        <h3
          style={{
            margin: "0 0 6px",
            fontWeight: 700,
            fontSize: "0.9rem",
            color: "var(--label)",
          }}
        >
          {title}
        </h3>
        <p
          style={{ color: "var(--label-2)", fontSize: 12, margin: "0 0 20px" }}
        >
          {msg}
        </p>
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          <Btn variant="secondary" onClick={onCancel}>
            Batal
          </Btn>
          <Btn variant={danger ? "danger" : "primary"} onClick={onOk}>
            {danger ? "Hapus" : "OK"}
          </Btn>
        </div>
      </div>
    </div>
  );
};

// ─── Info Row ─────────────────────────────────────────────────────
const InfoRow = ({ label, value, icon: Icon }) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      padding: "7px 0",
      borderBottom: "1px solid var(--sep)",
      gap: 12,
      flexWrap: "wrap",
    }}
  >
    <span
      style={{
        fontSize: 11,
        color: "var(--label-2)",
        fontWeight: 500,
        display: "flex",
        alignItems: "center",
        gap: 4,
      }}
    >
      {Icon && <Icon size={11} style={{ color: "var(--label-3)" }} />}
      {label}
    </span>
    <span
      style={{
        fontSize: 12,
        color: "var(--label)",
        fontWeight: 600,
        textAlign: "right",
      }}
    >
      {value || "—"}
    </span>
  </div>
);

// ─── Stat Card ────────────────────────────────────────────────────
const StatCard = ({ label, value, icon: Icon, color, sub }) => (
  <Card style={{ padding: "12px 14px" }} hover={false}>
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <div>
        <p
          style={{
            margin: "0 0 4px",
            fontSize: 10,
            color: "var(--label-2)",
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: ".5px",
          }}
        >
          {label}
        </p>
        <p
          style={{
            margin: 0,
            fontSize: "1.4rem",
            fontWeight: 800,
            color: "var(--label)",
            lineHeight: 1,
          }}
        >
          {value ?? "—"}
        </p>
        {sub && (
          <p
            style={{ margin: "3px 0 0", fontSize: 10, color: "var(--label-3)" }}
          >
            {sub}
          </p>
        )}
      </div>
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: "var(--fill-1)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Icon size={16} style={{ color: color || "var(--label-2)" }} />
      </div>
    </div>
  </Card>
);

// ═══════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════
export default function MaintenanceApp() {
  const [user] = useState(() => {
    try {
      return JSON.parse(atob(token().split(".")[1] || "e30="));
    } catch {
      return {};
    }
  });
  const isAdmin = user.role === "admin";
  const isSystem4g3s = user.role === "4g3s";
  const [tab, setTab] = useState("dashboard");
  const [personnelRole, setPersonnelRole] = useState(null);
  const [isPersonnel, setIsPersonnel] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const tick = useThemeTick();

  useEffect(() => {
    if (isAdmin) {
      setIsPersonnel(true);
      setPersonnelRole("admin");
      return;
    }
    if (isSystem4g3s) {
      setIsPersonnel(true);
      setPersonnelRole("4g3s");
      return;
    }
    api("GET", "/maintenance/personnel")
      .then((list) => {
        const found = list.find((p) => p.user_id === user.id);
        setIsPersonnel(!!found);
        setPersonnelRole(found?.role || null);
      })
      .catch(() => {});
  }, [isAdmin, isSystem4g3s, user.id]);

  const canEdit =
    isAdmin || personnelRole === "editor" || personnelRole === "admin";
  const is4g3s = isSystem4g3s || personnelRole === "4g3s";
  const canEditRecords = canEdit || is4g3s;
  const canManagePersonnel = isAdmin;

  const TABS = [
    { id: "dashboard", label: "Board", icon: BarChart2 },
    { id: "records", label: "Jobs", icon: ClipboardList },
    { id: "machines", label: "Mcn", icon: Monitor },
    { id: "schedules", label: "Sch", icon: Calendar },
    { id: "shiftcal", label: "Shift", icon: CalendarDays },
    ...(canManagePersonnel
      ? [{ id: "personnel", label: "User", icon: Users }]
      : []),
  ];

  if (!isPersonnel && !["dashboard", "shiftcal"].includes(tab)) {
    return (
      <div
        style={{ textAlign: "center", padding: 40, color: "var(--label)" }}
        key={tick}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: "var(--fill-1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 14px",
          }}
        >
          <Lock size={26} style={{ color: "var(--label-3)" }} />
        </div>
        <h3 style={{ fontWeight: 700, margin: "0 0 6px", fontSize: "1rem" }}>
          Akses Terbatas
        </h3>
        <p style={{ color: "var(--label-2)", fontSize: 12 }}>
          Anda bukan personil maintenance.
        </p>
        <Btn style={{ marginTop: 14 }} onClick={() => setTab("dashboard")}>
          Ke Dashboard
        </Btn>
      </div>
    );
  }

  return (
    <div
      style={{
        color: "var(--label)",
        maxWidth: "100%",
        overflowX: "hidden",
        padding: isMobile ? "0 2px" : "0",
      }}
      key={tick}
    >
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .m-anim { animation: fadeUp .2s ease; }
        @media (max-width: 768px) {
          .hide-mobile { display: none !important; }
          .grid-2 { grid-template-columns: 1fr !important; }
          .grid-3 { grid-template-columns: 1fr !important; }
          .grid-4 { grid-template-columns: 1fr !important; }
        }
        .scroll-x { width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .scroll-x table { width: 100%; min-width: 520px; border-collapse: collapse; font-size: 12px; }
        .scroll-x th { padding: 8px 10px; text-align: left; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; border-bottom: 1px solid var(--sep); white-space: nowrap; color: var(--label-3); background: var(--fill-1); position: sticky; top: 0; z-index: 1; }
        .scroll-x td { padding: 8px 10px; border-bottom: 1px solid var(--sep); vertical-align: middle; color: var(--label); white-space: nowrap; }
        .scroll-x tr:last-child td { border-bottom: none; }
        .scroll-x tr:hover td { background: var(--fill-1); }
        input:focus, select:focus, textarea:focus { border-color: var(--label) !important; }
        .tab-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; -ms-overflow-style: none; }
        .tab-scroll::-webkit-scrollbar { display: none; }
        @keyframes sheetUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .mnt-filter-sheet { animation: sheetUp .25s ease; }
        .mnt-filter-overlay { animation: fadeIn .2s ease; }
        .mnt-stat-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; -ms-overflow-style: none; padding-bottom: 2px; }
        .mnt-stat-scroll::-webkit-scrollbar { display: none; }
        .mnt-toolbar { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
        @media (max-width: 768px) {
          .mnt-toolbar { gap: 4px; }
          .mnt-toolbar .mnt-search { order: -1; flex: 1 1 100%; }
          .mnt-toolbar .mnt-actions { display: flex; gap: 4px; flex-wrap: wrap; flex: 1; }
        }
      `}</style>

      {/* Header - compact on mobile */}
      <div style={{ marginBottom: isMobile ? 8 : 16 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: isMobile ? 6 : 12,
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                fontSize: isMobile ? "1rem" : "1.25rem",
                fontWeight: 800,
                color: "var(--label)",
                lineHeight: 1.2,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Maintenance{" "}
              {isPersonnel && (
                <Chip
                  bg={ROLE[personnelRole]?.bg}
                  text={ROLE[personnelRole]?.text}
                  border={ROLE[personnelRole]?.border}
                  icon={Shield}
                  size="xs"
                >
                  {personnelRole}
                </Chip>
              )}
            </h2>
            {!isMobile && (
              <p
                style={{
                  margin: 0,
                  fontSize: 10,
                  color: "var(--label-2)",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Shield size={9} />
                {isAdmin ? "Admin" : personnelRole || "Guest"} · {user.name}
              </p>
            )}
          </div>
        </div>

        {/* Tab Bar - scrollable, icon-only on very small screens */}
        <div
          className="tab-scroll"
          style={{
            background: "var(--fill-1)",
            borderRadius: "var(--r-lg)",
            padding: 3,
            border: "1px solid var(--sep)",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 2,
              width: "100%",
            }}
          >
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                style={{
                  border: "none",
                  borderRadius: "var(--r-md)",
                  padding: isMobile ? "8px" : "7px 14px",
                  cursor: "pointer",
                  background:
                    tab === id ? "var(--bg-secondary)" : "transparent",
                  color: tab === id ? "var(--label)" : "var(--label-3)",
                  fontSize: 11,
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  transition: "all .15s",
                  whiteSpace: "nowrap",
                  boxShadow: tab === id ? "var(--shadow-xs)" : "none",
                  flex: 1,
                }}
              >
                <Icon size={14} />
                {!isMobile && label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="m-anim" key={tab}>
        {tab === "dashboard" && <TabDashboard isPersonnel={isPersonnel} />}
        {tab === "records" && isPersonnel && (
          <TabRecords isAdmin={isAdmin} user={user} canEdit={canEditRecords} />
        )}
        {tab === "machines" && isPersonnel && (
          <TabMachines isAdmin={isAdmin} canEdit={canEdit} />
        )}
        {tab === "schedules" && isPersonnel && (
          <TabSchedules isAdmin={isAdmin} canEdit={canEdit} />
        )}
        {tab === "shiftcal" && <TabShiftCalendar />}
        {tab === "personnel" && canManagePersonnel && <TabPersonnel />}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// DASHBOARD (Lengkap dengan semua card)
// ═══════════════════════════════════════════════════════════════════
function TabDashboard({ isPersonnel }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    type: "",
    personnel_id: "",
  });
  const [personnel, setPersonnel] = useState([]);
  const [recentSch, setRecentSch] = useState([]);
  const [trendMonths, setTrendMonths] = useState(6);
  const [showTrend, setShowTrend] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");

  const load = useCallback(() => {
    if (!isPersonnel) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const q = new URLSearchParams(
      Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    );
    Promise.all([
      api("GET", `/maintenance/analytics?${q}&months=${trendMonths}`),
      api("GET", "/maintenance/personnel"),
      api("GET", "/maintenance/schedules/recent"),
    ])
      .then(([a, p, s]) => {
        setData(a);
        setPersonnel(p);
        setRecentSch(s);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [filters, trendMonths, isPersonnel]);

  useEffect(() => {
    load();
  }, [load]);

  if (!isPersonnel)
    return (
      <Empty
        text="Daftar sebagai personil untuk melihat data"
        icon={BarChart2}
      />
    );

  const s = data?.summary || {};

  return (
    <div>
      {/* Action Bar */}
      <div
        style={{
          display: "flex",
          gap: 6,
          marginBottom: 10,
          alignItems: "center",
          flexWrap: isMobile ? "nowrap" : "wrap",
          width: isMobile ? "100%" : "auto",
        }}
      >
        <Btn
          variant="secondary"
          icon={Filter}
          size="sm"
          style={{ flex: isMobile ? 1 : "none", justifyContent: "center" }}
          onClick={() => setShowFilter(!showFilter)}
        >
          {isMobile ? "" : "Filter"}
        </Btn>
        <Btn
          variant="secondary"
          icon={Settings}
          size="sm"
          style={{ flex: isMobile ? 1 : "none", justifyContent: "center" }}
          onClick={() => setShowTrend(true)}
        >
          {isMobile ? "" : `Trend ${trendMonths}bln`}
        </Btn>
        <Btn
          variant="secondary"
          icon={Download}
          size="sm"
          style={{ flex: isMobile ? 1 : "none", justifyContent: "center" }}
          onClick={() => setShowExport(true)}
        >
          {isMobile ? "" : "Export"}
        </Btn>
        <div style={{ flex: isMobile ? 0 : 1 }} />
        <Btn
          icon={RefreshCw}
          size="sm"
          variant="secondary"
          style={{ flex: isMobile ? 1 : "none", justifyContent: "center" }}
          onClick={load}
        >
          {isMobile ? "" : "Refresh"}
        </Btn>
      </div>

      {/* Filter Panel - bottom sheet on mobile */}
      {showFilter &&
        (isMobile ? (
          <div
            className="mnt-filter-overlay"
            onClick={() => setShowFilter(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,.45)",
              zIndex: 999,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
            }}
          >
            <div
              className="mnt-filter-sheet"
              onClick={(e) => e.stopPropagation()}
              style={{
                background: "var(--bg-secondary)",
                borderRadius: "16px 16px 0 0",
                width: "100%",
                maxHeight: "70vh",
                overflowY: "auto",
                padding: "14px 16px 24px",
                borderTop: "1px solid var(--sep)",
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 4,
                  background: "var(--fill-2)",
                  margin: "0 auto 14px",
                }}
              />
              <p
                style={{
                  margin: "0 0 12px",
                  fontWeight: 700,
                  fontSize: 14,
                  color: "var(--label)",
                }}
              >
                Filter Dashboard
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <Inp
                  label="Dari"
                  type="date"
                  value={filters.from}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, from: e.target.value }))
                  }
                />
                <Inp
                  label="Sampai"
                  type="date"
                  value={filters.to}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, to: e.target.value }))
                  }
                />
                <Sel
                  label="Tipe"
                  value={filters.type}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, type: e.target.value }))
                  }
                >
                  <option value="">Semua Tipe</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="handling_problem">Handling</option>
                </Sel>
                <Sel
                  label="Personil"
                  value={filters.personnel_id}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, personnel_id: e.target.value }))
                  }
                >
                  <option value="">Semua Personil</option>
                  {personnel.map((p) => (
                    <option key={p.user_id} value={p.user_id}>
                      {p.name}
                    </option>
                  ))}
                </Sel>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <Btn
                  variant="secondary"
                  size="sm"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() =>
                    setFilters({ from: "", to: "", type: "", personnel_id: "" })
                  }
                >
                  Reset
                </Btn>
                <Btn
                  size="sm"
                  icon={Check}
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() => {
                    load();
                    setShowFilter(false);
                  }}
                >
                  Terapkan
                </Btn>
              </div>
            </div>
          </div>
        ) : (
          <Card style={{ padding: 14, marginBottom: 12 }} hover={false}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
                gap: 10,
                alignItems: "end",
              }}
            >
              <Inp
                label="Dari"
                type="date"
                value={filters.from}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, from: e.target.value }))
                }
              />
              <Inp
                label="Sampai"
                type="date"
                value={filters.to}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, to: e.target.value }))
                }
              />
              <Sel
                label="Tipe"
                value={filters.type}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, type: e.target.value }))
                }
              >
                <option value="">Semua Tipe</option>
                <option value="maintenance">Maintenance</option>
                <option value="handling_problem">Handling</option>
              </Sel>
              <Sel
                label="Personil"
                value={filters.personnel_id}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, personnel_id: e.target.value }))
                }
              >
                <option value="">Semua Personil</option>
                {personnel.map((p) => (
                  <option key={p.user_id} value={p.user_id}>
                    {p.name}
                  </option>
                ))}
              </Sel>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 6,
                marginTop: 10,
              }}
            >
              <Btn
                variant="secondary"
                size="sm"
                onClick={() =>
                  setFilters({ from: "", to: "", type: "", personnel_id: "" })
                }
              >
                Reset
              </Btn>
              <Btn
                size="sm"
                icon={Check}
                onClick={() => {
                  load();
                  setShowFilter(false);
                }}
              >
                Terapkan
              </Btn>
            </div>
          </Card>
        ))}

      {loading ? (
        <Spinner />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Stat Row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile
                ? "1fr 1fr"
                : "repeat(auto-fill, minmax(130px, 1fr))",
              gap: 8,
            }}
          >
            <div>
              <StatCard
                label="Total"
                value={s.total}
                icon={BarChart2}
                color="var(--label)"
              />
            </div>
            <div>
              <StatCard
                label="Maintenance"
                value={s.maintenance_count}
                icon={Wrench}
                color="var(--ios-blue)"
              />
            </div>
            <div>
              <StatCard
                label="Handling"
                value={s.handling_count}
                icon={AlertTriangle}
                color="var(--label-2)"
              />
            </div>
            <div>
              <StatCard
                label="Selesai"
                value={s.done_count}
                icon={CheckCircle}
                color="var(--ios-green)"
              />
            </div>
            <div>
              <StatCard
                label="Progress"
                value={s.progress_count}
                icon={PlayCircle}
                color="var(--ios-yellow)"
              />
            </div>
            <div>
              <StatCard
                label="P. Tinggi"
                value={s.high_count}
                icon={ArrowUpCircle}
                color="var(--ios-red)"
              />
            </div>
          </div>

          {/* Two Column Row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
              gap: 10,
            }}
            className="grid-2"
          >
            <Card style={{ padding: 14 }} hover={false}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 12,
                }}
              >
                <Activity size={14} style={{ color: "var(--label)" }} />
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 13,
                    color: "var(--label)",
                  }}
                >
                  Aktivitas Terbaru
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  maxHeight: 220,
                  overflowY: "auto",
                }}
              >
                {data?.timeline?.length ? (
                  data.timeline.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        gap: 8,
                        alignItems: "flex-start",
                      }}
                    >
                      <div
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background:
                            item.type === "maintenance"
                              ? "var(--ios-blue)"
                              : "var(--label-2)",
                          marginTop: 5,
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p
                          style={{
                            margin: "0 0 2px",
                            fontSize: 12,
                            fontWeight: 600,
                            color: "var(--label)",
                          }}
                        >
                          {item.title}
                        </p>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 10,
                            color: "var(--label-3)",
                          }}
                        >
                          {item.machine_name || "Non-Mesin"} ·{" "}
                          {fmtDateTime(item.created_at)}
                        </p>
                      </div>
                      <StatusChip s={item.status} size="xs" />
                    </div>
                  ))
                ) : (
                  <p
                    style={{ color: "var(--label-3)", fontSize: 12, margin: 0 }}
                  >
                    Belum ada aktivitas
                  </p>
                )}
              </div>
            </Card>

            <Card style={{ padding: 14 }} hover={false}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 12,
                }}
              >
                <Calendar size={14} style={{ color: "var(--label)" }} />
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 13,
                    color: "var(--label)",
                  }}
                >
                  Jadwal Mendatang
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  maxHeight: 220,
                  overflowY: "auto",
                }}
              >
                {recentSch?.length ? (
                  recentSch.map((sch) => (
                    <div
                      key={sch.id}
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <div
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background:
                            sch.days_until <= 1
                              ? "var(--ios-red)"
                              : "var(--ios-green)",
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p
                          style={{
                            margin: "0 0 2px",
                            fontSize: 12,
                            fontWeight: 600,
                            color: "var(--label)",
                          }}
                        >
                          {sch.machine_name}
                        </p>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 10,
                            color: "var(--label-3)",
                          }}
                        >
                          {fmtDate(sch.start_date)}
                          {sch.pic_name && ` · ${sch.pic_name}`}
                        </p>
                      </div>
                      <Chip
                        bg={
                          sch.days_until <= 1
                            ? "var(--fill-red)"
                            : "var(--fill-green)"
                        }
                        text={
                          sch.days_until <= 1
                            ? "var(--ios-red)"
                            : "var(--ios-green)"
                        }
                        border="var(--sep)"
                        size="xs"
                      >
                        {sch.days_until === 0
                          ? "Hari ini"
                          : `${sch.days_until}h`}
                      </Chip>
                    </div>
                  ))
                ) : (
                  <p
                    style={{ color: "var(--label-3)", fontSize: 12, margin: 0 }}
                  >
                    Tidak ada jadwal mendatang
                  </p>
                )}
              </div>
            </Card>
          </div>

          {/* Four Column Board Row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "repeat(4, 1fr)",
              gap: 10,
            }}
            className="grid-4"
          >
            {/* Top Mesin Maintenance */}
            <Card style={{ padding: 14 }} hover={false}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                <Wrench size={14} style={{ color: "var(--ios-blue)" }} />
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 12,
                    color: "var(--label)",
                  }}
                >
                  Top Maintenance
                </span>
              </div>
              <p
                style={{
                  margin: "0 0 8px",
                  fontSize: 9,
                  color: "var(--label-3)",
                }}
              >
                5 mesin paling banyak di-maintenance
              </p>
              {data?.topMaintenanceMachines?.length ? (
                data.topMaintenanceMachines.map((m, i) => {
                  const max =
                    data.topMaintenanceMachines[0]?.maintenance_count || 1;
                  return (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        marginBottom: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 9,
                          color: "var(--label-3)",
                          width: 12,
                          textAlign: "right",
                          flexShrink: 0,
                        }}
                      >
                        {i + 1}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: 2,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: "var(--label)",
                            }}
                          >
                            {m.name}
                          </span>
                          <span
                            style={{
                              fontSize: 10,
                              color: "var(--label-3)",
                              flexShrink: 0,
                            }}
                          >
                            {m.maintenance_count}×
                          </span>
                        </div>
                        <div
                          style={{
                            height: 3,
                            background: "var(--fill-1)",
                            borderRadius: 4,
                          }}
                        >
                          <div
                            style={{
                              height: 3,
                              width: `${(m.maintenance_count / max) * 100}%`,
                              background: "var(--ios-blue)",
                              borderRadius: 4,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p style={{ color: "var(--label-3)", fontSize: 11 }}>
                  Belum ada data
                </p>
              )}
            </Card>

            {/* Aktivitas Personil */}
            <Card style={{ padding: 14 }} hover={false}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                <Users size={14} style={{ color: "var(--ios-green)" }} />
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 12,
                    color: "var(--label)",
                  }}
                >
                  Aktivitas Personil
                </span>
              </div>
              <p
                style={{
                  margin: "0 0 8px",
                  fontSize: 9,
                  color: "var(--label-3)",
                }}
              >
                Jumlah tugas per personil
              </p>
              {data?.byPersonnel?.length ? (
                data.byPersonnel.slice(0, 5).map((p, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      gap: 6,
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 7,
                        background: "var(--fill-1)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: 10,
                        flexShrink: 0,
                        color: "var(--label-2)",
                        border: "1px solid var(--sep)",
                      }}
                    >
                      {p.name?.[0]}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: 2,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: "var(--label)",
                          }}
                        >
                          {p.name}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            color: "var(--label-3)",
                            flexShrink: 0,
                          }}
                        >
                          {p.c}
                        </span>
                      </div>
                      <div
                        style={{
                          height: 3,
                          background: "var(--fill-1)",
                          borderRadius: 4,
                        }}
                      >
                        <div
                          style={{
                            height: 3,
                            width: `${(p.c / (data.byPersonnel[0]?.c || 1)) * 100}%`,
                            background: "var(--ios-green)",
                            borderRadius: 4,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p style={{ color: "var(--label-3)", fontSize: 11 }}>
                  Belum ada data
                </p>
              )}
            </Card>

            {/* Sering Bermasalah */}
            <Card style={{ padding: 14 }} hover={false}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 10,
                }}
              >
                <AlertCircle size={14} style={{ color: "var(--ios-red)" }} />
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 12,
                    color: "var(--label)",
                  }}
                >
                  Sering Bermasalah
                </span>
              </div>
              <p
                style={{
                  margin: "0 0 8px",
                  fontSize: 9,
                  color: "var(--label-3)",
                }}
              >
                Mesin handling &gt;5× (6 bln)
              </p>
              {data?.topProblemMachines?.length ? (
                data.topProblemMachines.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 6,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p
                        style={{
                          margin: "0 0 1px",
                          fontSize: 11,
                          fontWeight: 600,
                          color: "var(--label)",
                        }}
                      >
                        {m.name}
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 9,
                          color: "var(--label-3)",
                        }}
                      >
                        {m.machine_code}
                      </p>
                    </div>
                    <Chip
                      bg="var(--fill-red)"
                      text="var(--ios-red)"
                      border="var(--sep)"
                      size="xs"
                    >
                      {m.problem_count}×
                    </Chip>
                  </div>
                ))
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    padding: "16px 0",
                    color: "var(--label-3)",
                  }}
                >
                  <CheckCircle
                    size={22}
                    style={{ color: "var(--ios-green)", marginBottom: 4 }}
                  />
                  <p style={{ margin: 0, fontSize: 11 }}>
                    Tidak ada mesin bermasalah
                  </p>
                </div>
              )}
            </Card>

            {/* Card Perlu Maintenance */}
            <Card
              style={{
                padding: 14,
                borderTop: `2.5px solid ${data?.neverMaintainedNote ? "var(--ios-yellow)" : "var(--ios-red)"}`,
              }}
              hover={false}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 6,
                }}
              >
                {data?.neverMaintainedNote ? (
                  <RotateCcw size={14} style={{ color: "var(--ios-yellow)" }} />
                ) : (
                  <AlertTriangle
                    size={14}
                    style={{ color: "var(--ios-red)" }}
                  />
                )}
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 12,
                    color: "var(--label)",
                  }}
                >
                  {data?.neverMaintainedNote
                    ? "Giliran Maintenance"
                    : "Belum Pernah Maint."}
                </span>
              </div>
              <p
                style={{
                  margin: "0 0 8px",
                  fontSize: 9,
                  color: "var(--label-3)",
                }}
              >
                {data?.neverMaintainedNote
                  ? "Semua mesin sudah pernah — paling lama tidak di-maintenance"
                  : "Mesin aktif yang belum pernah di-maintenance"}
              </p>
              {data?.neverMaintained?.length ? (
                <div
                  style={{
                    maxHeight: 140,
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  {data.neverMaintained.map((m, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "5px 7px",
                        borderRadius: 6,
                        background: "var(--fill-1)",
                        border: "1px solid var(--sep)",
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p
                          style={{
                            margin: "0 0 1px",
                            fontSize: 11,
                            fontWeight: 600,
                            color: "var(--label)",
                          }}
                        >
                          {m.name}
                        </p>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 9,
                            color: "var(--label-3)",
                          }}
                        >
                          {m.machine_code}
                          {m.location && ` · ${m.location}`}
                        </p>
                      </div>
                      {data.neverMaintainedNote && m.last_maintenance && (
                        <span
                          style={{
                            fontSize: 9,
                            color: "var(--label-3)",
                            flexShrink: 0,
                            marginLeft: 6,
                          }}
                        >
                          {fmtDate(m.last_maintenance)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: "center", padding: "14px 0" }}>
                  <CheckCircle
                    size={22}
                    style={{ color: "var(--ios-green)" }}
                  />
                  <p
                    style={{
                      margin: "4px 0 0",
                      fontSize: 11,
                      color: "var(--label-3)",
                    }}
                  >
                    Semua mesin dalam pantauan
                  </p>
                </div>
              )}
            </Card>
          </div>

          {/* Trend Bulanan */}
          <Card style={{ padding: 14 }} hover={false}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 12,
                flexWrap: "wrap",
              }}
            >
              <TrendingUp size={14} style={{ color: "var(--label)" }} />
              <span
                style={{ fontWeight: 700, fontSize: 12, color: "var(--label)" }}
              >
                Trend Bulanan
              </span>
              <span style={{ fontSize: 10, color: "var(--label-3)" }}>
                ({trendMonths} bulan)
              </span>
              <div style={{ flex: 1 }} />
              <Btn
                variant="secondary"
                size="xs"
                icon={Settings}
                onClick={() => setShowTrend(true)}
              >
                Atur
              </Btn>
            </div>
            {data?.monthly?.length ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-end",
                  gap: 3,
                  height: 90,
                  overflowX: "auto",
                  paddingBottom: 4,
                }}
              >
                {data.monthly.map((m, i) => {
                  const max = Math.max(...data.monthly.map((x) => x.c), 1);
                  return (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        minWidth: 24,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 2,
                      }}
                    >
                      <span style={{ fontSize: 8, color: "var(--label-3)" }}>
                        {m.c}
                      </span>
                      <div
                        style={{
                          display: "flex",
                          gap: 1,
                          alignItems: "flex-end",
                          height: 60,
                        }}
                      >
                        <div
                          style={{
                            width: 10,
                            height: Math.max((m.c / max) * 60, 2),
                            background: "var(--ios-blue)",
                            borderRadius: "3px 3px 0 0",
                            transition: "height .3s",
                          }}
                        />
                        <div
                          style={{
                            width: 10,
                            height: Math.max(((m.problems || 0) / max) * 60, 2),
                            background: "var(--label-2)",
                            borderRadius: "3px 3px 0 0",
                          }}
                        />
                      </div>
                      <span style={{ fontSize: 8, color: "var(--label-3)" }}>
                        {m.ym?.slice(5)}/{m.ym?.slice(2, 4)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p style={{ color: "var(--label-3)", fontSize: 11 }}>
                Belum ada data
              </p>
            )}
            <div
              style={{
                display: "flex",
                gap: 14,
                marginTop: 10,
                borderTop: "1px solid var(--sep)",
                paddingTop: 8,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  color: "var(--label-3)",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    background: "var(--ios-blue)",
                    borderRadius: 2,
                    display: "inline-block",
                  }}
                />{" "}
                Maintenance
              </span>
              <span
                style={{
                  fontSize: 10,
                  color: "var(--label-3)",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    background: "var(--label-2)",
                    borderRadius: 2,
                    display: "inline-block",
                  }}
                />{" "}
                Handling
              </span>
            </div>
          </Card>
        </div>
      )}

      <Modal
        open={showTrend}
        onClose={() => setShowTrend(false)}
        title="Pengaturan Trend"
        icon={Settings}
        size="sm"
      >
        <Sel
          label="Tampilkan bulan"
          value={trendMonths}
          onChange={(e) => setTrendMonths(+e.target.value)}
        >
          {[3, 6, 9, 12, 18, 24].map((n) => (
            <option key={n} value={n}>
              {n} Bulan
            </option>
          ))}
        </Sel>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 6,
            marginTop: 8,
          }}
        >
          <Btn variant="secondary" onClick={() => setShowTrend(false)}>
            Batal
          </Btn>
          <Btn
            onClick={() => {
              setShowTrend(false);
              load();
            }}
          >
            Terapkan
          </Btn>
        </div>
      </Modal>

      {showExport && (
        <ExportModal
          personnel={personnel}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
}

// ─── Export Modal ─────────────────────────────────────────────────
function ExportModal({ personnel, onClose }) {
  const [exp, setExp] = useState({
    from: "",
    to: "",
    personnel_id: "",
    type: "",
    format: "csv",
  });
  const [loading, setLoading] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");

  const doExport = async () => {
    setLoading(true);
    const q = new URLSearchParams(
      Object.fromEntries(Object.entries(exp).filter(([, v]) => v)),
    );
    try {
      if (exp.format === "pdf") {
        const response = await fetch(
          `${API}/maintenance/records/export/pdf?${q}`,
          {
            headers: { Authorization: `Bearer ${token()}` },
          },
        );
        if (!response.ok) {
          const err = await response
            .json()
            .catch(() => ({ message: "Gagal export PDF" }));
          throw new Error(err.message);
        }
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const filePrefix = exp.type === 'maintenance' ? 'maintenance'
                         : exp.type === 'handling_problem' ? 'handling'
                         : 'maintenance_handling';
        a.download = `${filePrefix}_${today()}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        toast.success("Export PDF berhasil");
      } else {
        const rows = await api("GET", `/maintenance/records/export?${q}`);
        if (!rows.length) throw new Error("Tidak ada data");
        const headers = [
          "ID",
          "Tipe",
          "Judul",
          "Deskripsi",
          "Mesin",
          "Kode",
          "Lokasi",
          "Status",
          "Prioritas",
          "Shift",
          "SQMPEST",
          "Kategori",
          "Tgl Kerja",
          "Personil",
          "Pembuat",
          "Jadwal",
          "Selesai",
          "Catatan",
          "Dibuat",
        ];
        const csv = [
          headers.join(","),
          ...rows.map((r) =>
            [
              r.id,
              r.type,
              `"${r.title}"`,
              `"${(r.description || "").replace(/"/g, '""')}"`,
              `"${r.machine_name || ""}"`,
              r.machine_code || "",
              `"${r.location || ""}"`,
              r.status,
              r.priority,
              r.shift || "",
              r.sqmpest || "",
              r.category || "",
              r.work_date || "",
              `"${r.personnel || ""}"`,
              `"${r.created_by || ""}"`,
              r.scheduled_date || "",
              r.completed_at || "",
              `"${(r.notes || "").replace(/"/g, '""')}"`,
              r.created_at,
            ].join(","),
          ),
        ].join("\n");
        const filePrefix = exp.type === 'maintenance' ? 'maintenance'
                         : exp.type === 'handling_problem' ? 'handling'
                         : 'maintenance_handling';
        const blob = new Blob(["\uFEFF" + csv], { type: "text/csv" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${filePrefix}_${today()}.csv`;
        a.click();
        toast.success("Export CSV berhasil");
      }
    } catch (e) {
      toast.error(e.message);
    }
    setLoading(false);
  };

  return (
    <Modal open onClose={onClose} title="Export Data" icon={Download}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
          gap: 10,
        }}
      >
        <Inp
          label="Dari"
          type="date"
          value={exp.from}
          onChange={(e) => setExp((x) => ({ ...x, from: e.target.value }))}
        />
        <Inp
          label="Sampai"
          type="date"
          value={exp.to}
          onChange={(e) => setExp((x) => ({ ...x, to: e.target.value }))}
        />
        <Sel
          label="Personil"
          value={exp.personnel_id}
          onChange={(e) =>
            setExp((x) => ({ ...x, personnel_id: e.target.value }))
          }
        >
          <option value="">Semua</option>
          {personnel.map((p) => (
            <option key={p.user_id} value={p.user_id}>
              {p.name}
            </option>
          ))}
        </Sel>
        <Sel
          label="Tipe"
          value={exp.type}
          onChange={(e) => setExp((x) => ({ ...x, type: e.target.value }))}
        >
          <option value="">Semua</option>
          <option value="maintenance">Maintenance</option>
          <option value="handling_problem">Handling</option>
        </Sel>
      </div>
      <Sel
        label="Format"
        value={exp.format}
        onChange={(e) => setExp((x) => ({ ...x, format: e.target.value }))}
        style={{ marginTop: 10 }}
      >
        <option value="csv">CSV (Spreadsheet)</option>
        <option value="pdf">PDF (dengan foto)</option>
      </Sel>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 6,
          marginTop: 12,
        }}
      >
        <Btn variant="secondary" onClick={onClose}>
          Batal
        </Btn>
        <Btn loading={loading} icon={Download} onClick={doExport}>
          Export {exp.format.toUpperCase()}
        </Btn>
      </div>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════
// TAB: RECORDS (Lengkap dengan semua fitur)
// ═══════════════════════════════════════════════════════════════════
function TabRecords({ isAdmin, user, canEdit }) {
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("timeline");
  const [filters, setFilters] = useState({
    q: "",
    type: "",
    status: "",
    machine_id: "",
    personnel_id: "",
    from: "",
    to: "",
    priority: "",
  });
  const [showFilter, setShowFilter] = useState(false);
  const [machines, setMachines] = useState([]);
  const [personnel, setPersonnel] = useState([]);
  const [showAdd, setShowAdd] = useState(null);
  const [detail, setDetail] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const isMobile = useMediaQuery("(max-width: 768px)");

  const load = useCallback(() => {
    setLoading(true);
    const q = new URLSearchParams({
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      page,
      limit: 50,
    });
    api("GET", `/maintenance/records?${q}`)
      .then((d) => {
        setRecords(d.rows || []);
        setTotal(d.total || 0);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => {
    load();
    api("GET", "/maintenance/machines")
      .then((m) => setMachines(m.rows || m || []))
      .catch(() => {});
    api("GET", "/maintenance/personnel")
      .then((p) => setPersonnel(Array.isArray(p) ? p : p.rows || []))
      .catch(() => {});
  }, [load]);

  const pages = Math.ceil(total / 50);

  const doDelete = async () => {
    try {
      await api("DELETE", `/maintenance/records/${deleteId}`);
      toast.success("Dihapus");
      load();
    } catch (e) {
      toast.error(e.message);
    }
    setDeleteId(null);
  };

  const boardGroups = [
    {
      key: "pending",
      label: "Pending",
      bg: "var(--fill-yellow)",
      accent: "var(--ios-yellow)",
    },
    {
      key: "in_progress",
      label: "In Progress",
      bg: "var(--fill-blue)",
      accent: "var(--ios-blue)",
    },
    {
      key: "done",
      label: "Selesai",
      bg: "var(--fill-green)",
      accent: "var(--ios-green)",
    },
  ];

  return (
    <div>
      {/* Toolbar - mobile-friendly layout */}
      <div className="mnt-toolbar" style={{ marginBottom: 10 }}>
        <div
          className="mnt-search"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flex: isMobile ? "1 1 100%" : 1,
            background: "var(--bg-secondary)",
            border: "1.5px solid var(--sep)",
            borderRadius: "var(--r-md)",
            padding: "6px 10px",
            minWidth: 0,
          }}
        >
          <Search
            size={13}
            style={{ color: "var(--label-3)", flexShrink: 0 }}
          />
          <input
            placeholder="Cari tugas..."
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && load()}
            style={{
              border: "none",
              background: "transparent",
              outline: "none",
              fontSize: 12,
              flex: 1,
              color: "var(--label)",
              minWidth: 0,
              width: "100%",
            }}
          />
        </div>
        <Seg
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: "list", label: "", icon: List },
            { value: "board", label: "", icon: Layout },
            { value: "timeline", label: "", icon: GitBranch },
          ]}
        />
        <div style={{ display: 'flex', gap: 6, flexWrap: isMobile ? 'nowrap' : 'wrap', width: isMobile ? '100%' : 'auto' }}>
          <Btn
            variant="secondary"
            icon={Filter}
            size="sm"
            style={{ flex: isMobile ? 1 : 'none', justifyContent: 'center' }}
            onClick={() => setShowFilter(!showFilter)}
          >
            {isMobile ? "" : "Filter"}
          </Btn>
          {canEdit && (
            <>
              <Btn
                icon={Plus}
                size="sm"
                style={{ flex: isMobile ? 1 : 'none', justifyContent: 'center' }}
                onClick={() => setShowAdd("maintenance")}
              >
                {isMobile ? "Maint." : "+ Maint."}
              </Btn>
              <Btn
                variant="secondary"
                icon={Plus}
                size="sm"
                style={{ flex: isMobile ? 1 : 'none', justifyContent: 'center' }}
                onClick={() => setShowAdd("handling_problem")}
              >
                {isMobile ? "Handl." : "+ Handling"}
              </Btn>
            </>
          )}
        </div>
      </div>

      {/* Filter Panel - bottom sheet on mobile */}
      {showFilter &&
        (isMobile ? (
          <div
            className="mnt-filter-overlay"
            onClick={() => setShowFilter(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,.45)",
              zIndex: 999,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
            }}
          >
            <div
              className="mnt-filter-sheet"
              onClick={(e) => e.stopPropagation()}
              style={{
                background: "var(--bg-secondary)",
                borderRadius: "16px 16px 0 0",
                width: "100%",
                maxHeight: "75vh",
                overflowY: "auto",
                padding: "14px 16px 24px",
                borderTop: "1px solid var(--sep)",
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 4,
                  background: "var(--fill-2)",
                  margin: "0 auto 14px",
                }}
              />
              <p
                style={{
                  margin: "0 0 12px",
                  fontWeight: 700,
                  fontSize: 14,
                  color: "var(--label)",
                }}
              >
                Filter Tugas
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <Sel
                  label="Tipe"
                  value={filters.type}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, type: e.target.value }))
                  }
                >
                  <option value="">Semua Tipe</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="handling_problem">Handling</option>
                </Sel>
                <Sel
                  label="Status"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, status: e.target.value }))
                  }
                >
                  <option value="">Semua Status</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Selesai</option>
                </Sel>
                <Sel
                  label="Prioritas"
                  value={filters.priority}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, priority: e.target.value }))
                  }
                >
                  <option value="">Semua</option>
                  <option value="high">Tinggi</option>
                  <option value="medium">Sedang</option>
                  <option value="low">Rendah</option>
                </Sel>
                <Sel
                  label="Mesin"
                  value={filters.machine_id}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, machine_id: e.target.value }))
                  }
                >
                  <option value="">Semua Mesin</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Sel>
                <Sel
                  label="Personil"
                  value={filters.personnel_id}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, personnel_id: e.target.value }))
                  }
                >
                  <option value="">Semua Personil</option>
                  {personnel.map((p) => (
                    <option key={p.user_id} value={p.user_id}>
                      {p.name}
                    </option>
                  ))}
                </Sel>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 8,
                  }}
                >
                  <Inp
                    label="Dari"
                    type="date"
                    value={filters.from}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, from: e.target.value }))
                    }
                  />
                  <Inp
                    label="Sampai"
                    type="date"
                    value={filters.to}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, to: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <Btn
                  variant="secondary"
                  size="sm"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() =>
                    setFilters({
                      q: "",
                      type: "",
                      status: "",
                      machine_id: "",
                      personnel_id: "",
                      from: "",
                      to: "",
                      priority: "",
                    })
                  }
                >
                  Reset
                </Btn>
                <Btn
                  size="sm"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() => {
                    setPage(1);
                    load();
                    setShowFilter(false);
                  }}
                >
                  Terapkan
                </Btn>
              </div>
            </div>
          </div>
        ) : (
          <Card style={{ padding: 12, marginBottom: 12 }} hover={false}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
                gap: 8,
              }}
            >
              <Sel
                label="Tipe"
                value={filters.type}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, type: e.target.value }))
                }
              >
                <option value="">Semua Tipe</option>
                <option value="maintenance">Maintenance</option>
                <option value="handling_problem">Handling</option>
              </Sel>
              <Sel
                label="Status"
                value={filters.status}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, status: e.target.value }))
                }
              >
                <option value="">Semua Status</option>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Selesai</option>
              </Sel>
              <Sel
                label="Prioritas"
                value={filters.priority}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, priority: e.target.value }))
                }
              >
                <option value="">Semua</option>
                <option value="high">Tinggi</option>
                <option value="medium">Sedang</option>
                <option value="low">Rendah</option>
              </Sel>
              <Sel
                label="Mesin"
                value={filters.machine_id}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, machine_id: e.target.value }))
                }
              >
                <option value="">Semua Mesin</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Sel>
              <Sel
                label="Personil"
                value={filters.personnel_id}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, personnel_id: e.target.value }))
                }
              >
                <option value="">Semua Personil</option>
                {personnel.map((p) => (
                  <option key={p.user_id} value={p.user_id}>
                    {p.name}
                  </option>
                ))}
              </Sel>
              <Inp
                label="Dari"
                type="date"
                value={filters.from}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, from: e.target.value }))
                }
              />
              <Inp
                label="Sampai"
                type="date"
                value={filters.to}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, to: e.target.value }))
                }
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 6,
                marginTop: 8,
              }}
            >
              <Btn
                variant="secondary"
                size="sm"
                onClick={() =>
                  setFilters({
                    q: "",
                    type: "",
                    status: "",
                    machine_id: "",
                    personnel_id: "",
                    from: "",
                    to: "",
                    priority: "",
                  })
                }
              >
                Reset
              </Btn>
              <Btn
                size="sm"
                onClick={() => {
                  setPage(1);
                  load();
                  setShowFilter(false);
                }}
              >
                Terapkan
              </Btn>
            </div>
          </Card>
        ))}

      <p style={{ margin: "0 0 8px", fontSize: 11, color: "var(--label-3)" }}>
        {total} tugas ditemukan
      </p>

      {loading ? (
        <Spinner />
      ) : records.length === 0 ? (
        <Empty text="Belum ada tugas" icon={ClipboardList} />
      ) : (
        <>
          {viewMode === "list" && (
            <Card style={{ overflow: "hidden" }} hover={false}>
              <div className="scroll-x">
                <table>
                  <thead>
                    <tr>
                      <th>Tipe</th>
                      <th>Judul</th>
                      <th className="hide-mobile">Mesin</th>
                      <th>Status</th>
                      <th>Prioritas</th>
                      <th className="hide-mobile">Shift</th>
                      <th className="hide-mobile">Personil</th>
                      <th>Tanggal</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <TypeChip t={r.type} />
                        </td>
                        <td
                          style={{
                            fontWeight: 600,
                            maxWidth: 180,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {r.title}
                        </td>
                        <td
                          className="hide-mobile"
                          style={{ color: "var(--label-3)", fontSize: 11 }}
                        >
                          {r.machine_name || (
                            <span style={{ fontStyle: "italic" }}>
                              Non-Mesin
                            </span>
                          )}
                        </td>
                        <td>
                          <StatusChip s={r.status} />
                        </td>
                        <td>
                          <PriorityChip p={r.priority} />
                        </td>
                        <td
                          className="hide-mobile"
                          style={{ fontSize: 11, color: "var(--label-3)" }}
                        >
                          {r.shift || "—"}
                        </td>
                        <td
                          className="hide-mobile"
                          style={{
                            fontSize: 11,
                            color: "var(--label-3)",
                            maxWidth: 120,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {r.personnel_names || "—"}
                        </td>
                        <td
                          style={{
                            fontSize: 11,
                            color: "var(--label-3)",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {fmtDate(r.created_at)}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 2 }}>
                            <Btn
                              size="xs"
                              variant="secondary"
                              icon={Eye}
                              onClick={() => setDetail(r.id)}
                            />
                            {isAdmin && (
                              <Btn
                                size="xs"
                                variant="secondary"
                                onClick={() => setDeleteId(r.id)}
                              >
                                <Trash2
                                  size={11}
                                  style={{ color: "var(--ios-red)" }}
                                />
                              </Btn>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {viewMode === "board" && (
            <div
              style={{
                display: "flex",
                overflowX: "auto",
                gap: 10,
                paddingBottom: 8,
                scrollSnapType: isMobile ? "x mandatory" : "none",
                WebkitOverflowScrolling: "touch",
              }}
            >
              {boardGroups.map((g) => {
                const cols = records.filter((r) => r.status === g.key);
                return (
                  <div
                    key={g.key}
                    style={{
                      minWidth: isMobile ? "85vw" : 0,
                      flex: isMobile ? "0 0 auto" : 1,
                      scrollSnapAlign: "center",
                      background: g.bg,
                      borderRadius: "var(--r-lg)",
                      padding: 10,
                      border: `1px solid var(--sep)`,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 8,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 11,
                          color: g.accent,
                        }}
                      >
                        {g.label}
                      </span>
                      <Chip
                        bg="var(--fill-1)"
                        text="var(--label-2)"
                        border="var(--sep)"
                        size="xs"
                      >
                        {cols.length}
                      </Chip>
                    </div>
                    {cols.length === 0 ? (
                      <Empty text="Kosong" icon={Layers} />
                    ) : (
                      cols.map((r) => (
                        <Card
                          key={r.id}
                          style={{ padding: 10, marginBottom: 6 }}
                          onClick={() => setDetail(r.id)}
                        >
                          <div
                            style={{
                              display: "flex",
                              gap: 3,
                              marginBottom: 5,
                              flexWrap: "wrap",
                            }}
                          >
                            <TypeChip t={r.type} />
                            <PriorityChip p={r.priority} size="xs" />
                          </div>
                          <p
                            style={{
                              margin: "0 0 3px",
                              fontWeight: 600,
                              fontSize: 11,
                              color: "var(--label)",
                            }}
                          >
                            {r.title}
                          </p>
                          <p
                            style={{
                              margin: "0 0 2px",
                              fontSize: 10,
                              color: "var(--label-3)",
                              display: "flex",
                              alignItems: "center",
                              gap: 3,
                            }}
                          >
                            <Monitor size={9} /> {r.machine_name || "Non-Mesin"}
                          </p>
                          {r.personnel_names && (
                            <p
                              style={{
                                margin: 0,
                                fontSize: 10,
                                color: "var(--label-3)",
                                display: "flex",
                                alignItems: "center",
                                gap: 3,
                              }}
                            >
                              <User size={9} /> {r.personnel_names}
                            </p>
                          )}
                          <p
                            style={{
                              margin: "4px 0 0",
                              fontSize: 9,
                              color: "var(--label-3)",
                            }}
                          >
                            {fmtDate(r.created_at)}
                          </p>
                        </Card>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === "timeline" && (
            <div style={{ position: "relative", paddingLeft: 16 }}>
              <div
                style={{
                  position: "absolute",
                  left: 6,
                  top: 0,
                  bottom: 0,
                  width: 2,
                  background: "var(--sep)",
                }}
              />
              {records.map((r) => (
                <div
                  key={r.id}
                  style={{ position: "relative", marginBottom: 10 }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: -13,
                      top: 12,
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: STATUS[r.status]?.text || "var(--label-2)",
                      border: `2px solid var(--bg-secondary)`,
                    }}
                  />
                  <Card style={{ padding: 12 }} hover={false}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                        gap: 8,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            gap: 4,
                            marginBottom: 6,
                            flexWrap: "wrap",
                          }}
                        >
                          <TypeChip t={r.type} />
                          <StatusChip s={r.status} size="xs" />
                          <PriorityChip p={r.priority} size="xs" />
                        </div>
                        <p
                          style={{
                            margin: "0 0 3px",
                            fontWeight: 700,
                            fontSize: 12,
                            color: "var(--label)",
                          }}
                        >
                          {r.title}
                        </p>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 10,
                            color: "var(--label-3)",
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 2,
                            }}
                          >
                            <Monitor size={10} />{" "}
                            {r.machine_name || "Non-Mesin"}
                          </span>
                          {r.shift && <span>· Shift {r.shift}</span>}
                          {r.personnel_names && (
                            <span
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 2,
                              }}
                            >
                              · <User size={10} /> {r.personnel_names}
                            </span>
                          )}
                        </p>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <p
                          style={{
                            margin: "0 0 5px",
                            fontSize: 10,
                            color: "var(--label-3)",
                          }}
                        >
                          {fmtDate(r.created_at)}
                        </p>
                        <Btn
                          size="xs"
                          variant="secondary"
                          icon={Eye}
                          onClick={() => setDetail(r.id)}
                        >
                          Detail
                        </Btn>
                      </div>
                    </div>
                  </Card>
                </div>
              ))}
            </div>
          )}

          {pages > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid var(--sep)",
                flexWrap: "wrap",
                gap: 6,
              }}
            >
              <span style={{ fontSize: 11, color: "var(--label-3)" }}>
                {records.length} dari {total}
              </span>
              <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
                <Btn
                  size="xs"
                  variant="secondary"
                  disabled={page <= 1}
                  icon={ChevronLeft}
                  onClick={() => setPage((p) => p - 1)}
                />
                <span
                  style={{
                    fontSize: 11,
                    padding: "0 6px",
                    color: "var(--label-2)",
                  }}
                >
                  {page}/{pages}
                </span>
                <Btn
                  size="xs"
                  variant="secondary"
                  disabled={page >= pages}
                  icon={ChevronRight}
                  onClick={() => setPage((p) => p + 1)}
                />
              </div>
            </div>
          )}
        </>
      )}

      {showAdd && (
        <AddRecordModal
          type={showAdd}
          onClose={() => setShowAdd(null)}
          onSuccess={() => {
            setShowAdd(null);
            load();
            toast.success("Tugas berhasil dibuat");
          }}
        />
      )}
      {detail && (
        <RecordDetail
          id={detail}
          isAdmin={isAdmin}
          canEdit={canEdit}
          onClose={() => setDetail(null)}
          onUpdate={load}
        />
      )}
      <Confirm
        open={!!deleteId}
        title="Hapus Tugas?"
        msg="Tugas ini akan dihapus permanen."
        onOk={doDelete}
        onCancel={() => setDeleteId(null)}
        danger
      />
    </div>
  );
}

// ─── Add Record Modal ─────────────────────────────────────────────
function AddRecordModal({ type, onClose, onSuccess }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "medium",
    machine_id: "",
    schedule_id: "",
    personnel_ids: [],
    shift: "",
    sqmpest: "",
    work_date: today(),
    notes: "",
    category: "",
  });
  const [checklists, setChecklists] = useState([]);
  const [beforeFiles, setBeforeFiles] = useState([]);
  const [afterFiles, setAfterFiles] = useState([]);
  const [machines, setMachines] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [personnel, setPersonnel] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sqmpestVariants, setSqmpestVariants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const isMobile = useMediaQuery("(max-width: 768px)");
  const isHandling = type === "handling_problem";

  useEffect(() => {
    api("GET", "/maintenance/machines")
      .then((r) => setMachines(Array.isArray(r) ? r : r.rows || []))
      .catch(() => {});
    api("GET", "/maintenance/personnel")
      .then((r) => setPersonnel(Array.isArray(r) ? r : r.rows || []))
      .catch(() => {});
    api("GET", "/maintenance/categories")
      .then((r) => setCategories(r.categories || []))
      .catch(() => {});
    api("GET", "/maintenance/sqmpest-variants")
      .then((r) => setSqmpestVariants(r.variants || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.schedule_id || !schedules.length) return;
    const sch = schedules.find(
      (s) => String(s.id) === String(form.schedule_id),
    );
    if (sch?.pic_user_id)
      setForm((f) => ({
        ...f,
        personnel_ids: [
          sch.pic_user_id,
          ...f.personnel_ids.filter((x) => x !== sch.pic_user_id),
        ],
      }));
  }, [form.schedule_id]);

  useEffect(() => {
    if (form.machine_id && type === "maintenance") {
      api("GET", `/maintenance/schedules?machine_id=${form.machine_id}`)
        .then((r) => setSchedules(Array.isArray(r) ? r : r.rows || []))
        .catch(() => {});
      api("GET", `/maintenance/machines/${form.machine_id}/checklists`)
        .then((r) =>
          setChecklists(
            Array.isArray(r)
              ? r
              : (r.rows || []).map((c) => ({
                  ...c,
                  is_checked: false,
                  notes: "",
                })),
          ),
        )
        .catch(() => {});
    } else {
      setSchedules([]);
      setChecklists([]);
    }
  }, [form.machine_id, type]);

  const validate = () => {
    const e = {};
    if (!form.title) e.title = "Judul wajib";
    if (type === "maintenance" && !form.machine_id)
      e.machine_id = "Mesin wajib untuk Maintenance";
    if (type === "maintenance" && !form.schedule_id)
      e.schedule_id = "Jadwal wajib";

    const missingChecklists = checklists.filter(
      (c) => c.is_required && !c.is_checked,
    );
    if (missingChecklists.length > 0)
      e.checklists = "Semua checklist wajib harus dicentang";

    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (Array.isArray(v)) v.forEach((item) => fd.append(k + "[]", item));
        else if (v !== undefined && v !== null && v !== "") fd.append(k, v);
      });
      fd.set("type", type);
      fd.set("status", "done");
      fd.set("completed_at", new Date().toISOString());
      if (checklists.length > 0) {
        fd.set(
          "checklists",
          JSON.stringify(
            checklists.map((c) => ({
              checklist_id: c.id,
              is_checked: c.is_checked ? 1 : 0,
              notes: c.notes || "",
            })),
          ),
        );
      }
      beforeFiles.forEach((f) => fd.append("before", f));
      afterFiles.forEach((f) => fd.append("after", f));
      await api("POST", "/maintenance/records", fd, true);
      onSuccess();
    } catch (e) {
      toast.error(e.message);
      setLoading(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={
        type === "maintenance"
          ? "Tambah Maintenance"
          : "Tambah Handling Problem"
      }
      icon={type === "maintenance" ? Wrench : AlertTriangle}
      size="lg"
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
          gap: "0 12px",
        }}
      >
        <Inp
          label="Judul"
          required
          value={form.title}
          error={errors.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder="Judul kegiatan..."
        />

        <Sel
          label="Mesin"
          required={!isHandling}
          value={form.machine_id}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              machine_id: e.target.value,
              schedule_id: "",
            }))
          }
        >
          {isHandling && <option value="">— Tanpa Mesin —</option>}
          {!isHandling && <option value="">Pilih Mesin</option>}
          {machines
            .filter((m) => m.status === "active")
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.machine_code})
              </option>
            ))}
        </Sel>
        {errors.machine_id && (
          <p
            style={{
              color: "var(--ios-red)",
              fontSize: 10,
              gridColumn: "1/-1",
              margin: "-6px 0 6px",
            }}
          >
            {errors.machine_id}
          </p>
        )}

        {type === "maintenance" && (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <Sel
              label="Jadwal"
              required
              value={form.schedule_id}
              onChange={(e) =>
                setForm((f) => ({ ...f, schedule_id: e.target.value }))
              }
            >
              <option value="">Pilih Jadwal</option>
              {schedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {fmtDate(s.start_date)}
                  {s.end_date !== s.start_date && ` - ${fmtDate(s.end_date)}`}
                  {s.pic_name && ` [${s.pic_name}]`}
                </option>
              ))}
            </Sel>
            {errors.schedule_id && (
              <p
                style={{
                  color: "var(--ios-red)",
                  fontSize: 10,
                  margin: "-6px 0 6px",
                }}
              >
                {errors.schedule_id}
              </p>
            )}
          </div>
        )}

        <Sel
          label="Prioritas"
          value={form.priority}
          onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
        >
          <option value="low">Rendah</option>
          <option value="medium">Sedang</option>
          <option value="high">Tinggi</option>
        </Sel>

        <Sel
          label="Shift"
          value={form.shift}
          onChange={(e) => setForm((f) => ({ ...f, shift: e.target.value }))}
        >
          <option value="">— Pilih Shift —</option>
          <option value="I">Shift I</option>
          <option value="II">Shift II</option>
          <option value="III">Shift III</option>
        </Sel>

        <Sel
          label="Kategori"
          value={form.category}
          onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
        >
          <option value="">— Pilih Kategori —</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Sel>

        <Sel
          label="SQMPEST"
          value={form.sqmpest}
          onChange={(e) => setForm((f) => ({ ...f, sqmpest: e.target.value }))}
        >
          <option value="">— Pilih SQMPEST —</option>
          {sqmpestVariants.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </Sel>
        <Inp
          label="Tanggal Kerja"
          type="date"
          value={form.work_date}
          onChange={(e) =>
            setForm((f) => ({ ...f, work_date: e.target.value }))
          }
        />
      </div>

      {checklists.length > 0 && (
        <div
          style={{
            border: "1px solid var(--sep)",
            borderRadius: "var(--r-md)",
            padding: 12,
            marginBottom: 12,
            background: "var(--bg-secondary)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <div
              style={{ fontWeight: 600, fontSize: 11, color: "var(--label)" }}
            >
              Checklist Mesin
            </div>
            {errors.checklists && (
              <div style={{ color: "var(--ios-red)", fontSize: 10 }}>
                {errors.checklists}
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {checklists.map((cl, i) => (
              <label
                key={cl.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={cl.is_checked}
                  onChange={(e) => {
                    const newCl = [...checklists];
                    newCl[i].is_checked = e.target.checked;
                    setChecklists(newCl);
                  }}
                  style={{ marginTop: 3, accentColor: "var(--accent)" }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--label)",
                      fontWeight: 500,
                    }}
                  >
                    {cl.item_name}{" "}
                    {cl.is_required ? (
                      <span style={{ color: "var(--ios-red)" }}>*</span>
                    ) : (
                      ""
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="Catatan checklist (opsional)"
                    value={cl.notes}
                    onChange={(e) => {
                      const newCl = [...checklists];
                      newCl[i].notes = e.target.value;
                      setChecklists(newCl);
                    }}
                    style={{
                      width: "100%",
                      marginTop: 4,
                      height: 26,
                      fontSize: 10,
                      border: "1px solid var(--sep)",
                      borderRadius: 4,
                      padding: "0 6px",
                      background: "var(--bg-p)",
                      color: "var(--label)",
                    }}
                  />
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      <Txt
        label="Deskripsi"
        value={form.description}
        onChange={(e) =>
          setForm((f) => ({ ...f, description: e.target.value }))
        }
        placeholder="Detail kegiatan..."
      />
      <Txt
        label="Catatan"
        value={form.notes}
        onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
        placeholder="Catatan tambahan..."
      />

      <Field label="Personil" hint={`${form.personnel_ids.length} dipilih`}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
            gap: 3,
            maxHeight: 130,
            overflowY: "auto",
            border: "1.5px solid var(--sep)",
            borderRadius: "var(--r-md)",
            padding: 6,
            background: "var(--bg-secondary)",
          }}
        >
          {personnel.map((p) => {
            const active = form.personnel_ids.includes(p.user_id);
            return (
              <label
                key={p.user_id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  cursor: "pointer",
                  padding: "4px 6px",
                  borderRadius: "var(--r-md)",
                  background: active ? "var(--fill-1)" : "transparent",
                  transition: "background .15s",
                  fontSize: 11,
                }}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() =>
                    setForm((f) => ({
                      ...f,
                      personnel_ids: active
                        ? f.personnel_ids.filter((x) => x !== p.user_id)
                        : [...f.personnel_ids, p.user_id],
                    }))
                  }
                  style={{ accentColor: "var(--label)" }}
                />
                <span style={{ fontWeight: 500, color: "var(--label)" }}>
                  {p.name}
                </span>
                {p.role && <RoleChip r={p.role} />}
              </label>
            );
          })}
        </div>
      </Field>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
          gap: 10,
          marginBottom: 12,
        }}
      >
        {[
          ["before", "Sebelum", beforeFiles, setBeforeFiles],
          ["after", "Sesudah", afterFiles, setAfterFiles],
        ].map(([key, label, files, setFiles]) => (
          <div
            key={key}
            style={{
              border: "1.5px dashed var(--sep)",
              borderRadius: "var(--r-md)",
              padding: 10,
            }}
          >
            <p
              style={{
                margin: "0 0 6px",
                fontSize: 10,
                fontWeight: 600,
                color: "var(--label-2)",
                display: "flex",
                alignItems: "center",
                gap: 3,
              }}
            >
              <Camera size={11} />
              Foto {label}
            </p>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => setFiles(Array.from(e.target.files))}
              style={{ fontSize: 11, width: "100%" }}
            />
            {files.length > 0 && (
              <div
                style={{
                  display: "flex",
                  gap: 4,
                  marginTop: 6,
                  flexWrap: "wrap",
                }}
              >
                {files.map((f, i) => (
                  <img
                    key={i}
                    src={URL.createObjectURL(f)}
                    alt=""
                    style={{
                      width: 40,
                      height: 40,
                      objectFit: "cover",
                      borderRadius: 5,
                      border: "1px solid var(--sep)",
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
        <Btn variant="secondary" onClick={onClose}>
          Batal
        </Btn>
        <Btn loading={loading} icon={Save} onClick={submit}>
          Simpan
        </Btn>
      </div>
    </Modal>
  );
}

// ─── Record Detail ────────────────────────────────────────────────
function RecordDetail({ id, isAdmin, canEdit, onClose, onUpdate }) {
  const [rec, setRec] = useState(null);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState(null);
  const [newBefore, setNewBefore] = useState([]);
  const [newAfter, setNewAfter] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sqmpestVariants, setSqmpestVariants] = useState([]);
  const isMobile = useMediaQuery("(max-width: 768px)");

  const load = () => {
    api("GET", `/maintenance/records/${id}`)
      .then((d) => {
        setRec(d);
        setForm({
          status: d.status,
          priority: d.priority,
          notes: d.notes || "",
          title: d.title,
          description: d.description || "",
          shift: d.shift || "",
          sqmpest: d.sqmpest || "",
          work_date: d.work_date || "",
          category: d.category || "",
        });
      })
      .catch(() => {});
  };
  useEffect(() => {
    load();
    api("GET", "/maintenance/categories")
      .then((r) => setCategories(r.categories || []))
      .catch(() => {});
    api("GET", "/maintenance/sqmpest-variants")
      .then((r) => setSqmpestVariants(r.variants || []))
      .catch(() => {});
  }, [id]);

  const save = async () => {
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== undefined) fd.append(k, v);
      });
      if (form.status === "done" && !rec.completed_at)
        fd.append("completed_at", new Date().toISOString());
      newBefore.forEach((f) => fd.append("before", f));
      newAfter.forEach((f) => fd.append("after", f));
      await api("PUT", `/maintenance/records/${id}`, fd, true);
      toast.success("Data diperbarui");
      load();
      onUpdate();
      setEdit(false);
      setNewBefore([]);
      setNewAfter([]);
    } catch (e) {
      toast.error(e.message);
    }
    setLoading(false);
  };

  if (!rec)
    return (
      <Modal open onClose={onClose} title="Detail Tugas">
        <Spinner />
      </Modal>
    );

  const beforePhotos = rec.photos?.filter((p) => p.type === "before") || [];
  const afterPhotos = rec.photos?.filter((p) => p.type === "after") || [];

  return (
    <Modal
      open
      onClose={onClose}
      title={rec.title}
      icon={ClipboardList}
      size="lg"
    >
      {gallery && (
        <PhotoGallery photos={gallery} onClose={() => setGallery(null)} />
      )}

      <div
        style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 14 }}
      >
        <TypeChip t={rec.type} />
        <StatusChip s={rec.status} />
        <PriorityChip p={rec.priority} />
        {rec.shift && (
          <Chip
            bg="var(--fill-1)"
            text="var(--label-2)"
            border="var(--sep)"
            size="xs"
          >
            Shift {rec.shift}
          </Chip>
        )}
        {rec.category && (
          <Chip
            bg="var(--fill-1)"
            text="var(--label-2)"
            border="var(--sep)"
            icon={Tag}
            size="xs"
          >
            {rec.category}
          </Chip>
        )}
      </div>

      {edit ? (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
              gap: "0 12px",
            }}
          >
            <Inp
              label="Judul"
              value={form.title}
              onChange={(e) =>
                setForm((f) => ({ ...f, title: e.target.value }))
              }
            />
            <Sel
              label="Status"
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.value }))
              }
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Selesai</option>
            </Sel>
            <Sel
              label="Prioritas"
              value={form.priority}
              onChange={(e) =>
                setForm((f) => ({ ...f, priority: e.target.value }))
              }
            >
              <option value="low">Rendah</option>
              <option value="medium">Sedang</option>
              <option value="high">Tinggi</option>
            </Sel>
            <Sel
              label="Shift"
              value={form.shift}
              onChange={(e) =>
                setForm((f) => ({ ...f, shift: e.target.value }))
              }
            >
              <option value="">—</option>
              <option value="I">Shift I</option>
              <option value="II">Shift II</option>
              <option value="III">Shift III</option>
            </Sel>
            <Sel
              label="Kategori"
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({ ...f, category: e.target.value }))
              }
            >
              <option value="">— Pilih Kategori —</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Sel>
            <Sel
              label="SQMPEST"
              value={form.sqmpest}
              onChange={(e) =>
                setForm((f) => ({ ...f, sqmpest: e.target.value }))
              }
            >
              <option value="">— Pilih SQMPEST —</option>
              {sqmpestVariants.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </Sel>
            <Inp
              label="Tanggal Kerja"
              type="date"
              value={form.work_date}
              onChange={(e) =>
                setForm((f) => ({ ...f, work_date: e.target.value }))
              }
            />
          </div>
          <Txt
            label="Deskripsi"
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
          />
          <Txt
            label="Catatan"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
              gap: 10,
              marginBottom: 12,
            }}
          >
            {[
              ["+ Foto Sebelum", newBefore, setNewBefore],
              ["+ Foto Sesudah", newAfter, setNewAfter],
            ].map(([lbl, files, setFiles]) => (
              <div
                key={lbl}
                style={{
                  border: "1.5px dashed var(--sep)",
                  borderRadius: "var(--r-md)",
                  padding: 10,
                }}
              >
                <p
                  style={{
                    margin: "0 0 5px",
                    fontSize: 10,
                    fontWeight: 600,
                    color: "var(--label-2)",
                  }}
                >
                  {lbl}
                </p>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setFiles(Array.from(e.target.files))}
                  style={{ fontSize: 11, width: "100%" }}
                />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
            <Btn variant="secondary" onClick={() => setEdit(false)}>
              Batal
            </Btn>
            <Btn loading={loading} icon={Save} onClick={save}>
              Simpan
            </Btn>
          </div>
        </>
      ) : (
        <>
          <div style={{ marginBottom: 14 }}>
            <InfoRow
              label="Mesin"
              value={
                rec.machine_name
                  ? `${rec.machine_name} (${rec.machine_code})`
                  : "Non-Mesin"
              }
              icon={Monitor}
            />
            {rec.location && (
              <InfoRow label="Lokasi" value={rec.location} icon={MapPin} />
            )}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
                gap: "0 12px",
              }}
            >
              <InfoRow
                label="Jadwal"
                value={fmtDate(rec.scheduled_date)}
                icon={Calendar}
              />
              <InfoRow
                label="Tgl Kerja"
                value={fmtDate(rec.work_date)}
                icon={Calendar}
              />
              <InfoRow label="Shift" value={rec.shift} icon={Clock} />
              <InfoRow label="SQMPEST" value={rec.sqmpest} icon={FileText} />
              {rec.category && (
                <InfoRow label="Kategori" value={rec.category} icon={Tag} />
              )}
              <InfoRow
                label="Dibuat"
                value={fmtDateTime(rec.created_at)}
                icon={Clock}
              />
              <InfoRow
                label="Selesai"
                value={fmtDateTime(rec.completed_at)}
                icon={CheckCircle}
              />
            </div>
          </div>

          {rec.personnel?.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <p
                style={{
                  margin: "0 0 6px",
                  fontSize: 10,
                  fontWeight: 600,
                  color: "var(--label-2)",
                  textTransform: "uppercase",
                  letterSpacing: ".4px",
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                <Users size={10} />
                Personil
              </p>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {rec.personnel.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                      background: "var(--fill-1)",
                      borderRadius: "var(--r-full)",
                      padding: "3px 9px",
                      border: "1px solid var(--sep)",
                    }}
                  >
                    <div
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: "50%",
                        background: "var(--fill-2)",
                        color: "var(--label-2)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 9,
                        fontWeight: 700,
                      }}
                    >
                      {p.name[0]}
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--label)",
                      }}
                    >
                      {p.name}
                    </span>
                    {p.nip && (
                      <span style={{ fontSize: 10, color: "var(--label-3)" }}>
                        {p.nip}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {rec.checklists?.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <p
                style={{
                  margin: "0 0 6px",
                  fontSize: 10,
                  fontWeight: 600,
                  color: "var(--label-2)",
                  textTransform: "uppercase",
                  letterSpacing: ".4px",
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                <ClipboardList size={10} />
                Checklist Mesin
              </p>
              <div
                style={{
                  border: "1px solid var(--sep)",
                  borderRadius: "var(--r-md)",
                  overflow: "hidden",
                }}
              >
                {rec.checklists.map((cl, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      gap: 8,
                      padding: "8px 10px",
                      borderBottom:
                        i === rec.checklists.length - 1
                          ? "none"
                          : "1px solid var(--sep)",
                      background: "var(--bg-secondary)",
                      alignItems: "center",
                    }}
                  >
                    <div
                      style={{
                        color: cl.is_checked
                          ? "var(--ios-green)"
                          : "var(--label-3)",
                      }}
                    >
                      {cl.is_checked ? (
                        <CheckCircle size={14} />
                      ) : (
                        <Circle size={14} />
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 11,
                          fontWeight: 500,
                          color: "var(--label)",
                          textDecoration: cl.is_checked
                            ? "line-through"
                            : "none",
                        }}
                      >
                        {cl.item_name}{" "}
                        {cl.is_required ? (
                          <span style={{ color: "var(--ios-red)" }}>*</span>
                        ) : (
                          ""
                        )}
                      </p>
                      {cl.notes && (
                        <p
                          style={{
                            margin: "2px 0 0",
                            fontSize: 10,
                            color: "var(--label-3)",
                          }}
                        >
                          {cl.notes}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {rec.description && (
            <div style={{ marginBottom: 10 }}>
              <p
                style={{
                  margin: "0 0 4px",
                  fontSize: 10,
                  fontWeight: 600,
                  color: "var(--label-2)",
                  textTransform: "uppercase",
                  letterSpacing: ".4px",
                }}
              >
                Deskripsi
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  lineHeight: 1.6,
                  color: "var(--label)",
                }}
              >
                {rec.description}
              </p>
            </div>
          )}
          {rec.notes && (
            <div style={{ marginBottom: 10 }}>
              <p
                style={{
                  margin: "0 0 4px",
                  fontSize: 10,
                  fontWeight: 600,
                  color: "var(--label-2)",
                  textTransform: "uppercase",
                  letterSpacing: ".4px",
                }}
              >
                Catatan
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  lineHeight: 1.6,
                  color: "var(--label)",
                }}
              >
                {rec.notes}
              </p>
            </div>
          )}

          {[
            ["Sebelum", beforePhotos],
            ["Sesudah", afterPhotos],
          ].map(
            ([lbl, photos]) =>
              photos.length > 0 && (
                <div key={lbl} style={{ marginBottom: 12 }}>
                  <p
                    style={{
                      margin: "0 0 6px",
                      fontSize: 10,
                      fontWeight: 600,
                      color: "var(--label-2)",
                      textTransform: "uppercase",
                      letterSpacing: ".4px",
                      display: "flex",
                      alignItems: "center",
                      gap: 3,
                    }}
                  >
                    <Image size={10} />
                    Foto {lbl} ({photos.length})
                  </p>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {photos.map((p) => (
                      <img
                        key={p.id}
                        src={API + p.url}
                        alt=""
                        onClick={() => setGallery(photos)}
                        style={{
                          width: 64,
                          height: 64,
                          objectFit: "cover",
                          borderRadius: 7,
                          border: "1px solid var(--sep)",
                          cursor: "pointer",
                        }}
                      />
                    ))}
                  </div>
                </div>
              ),
          )}

          {canEdit && (
            <Btn
              style={{ width: "100%", justifyContent: "center" }}
              icon={Edit}
              onClick={() => setEdit(true)}
            >
              Edit / Update
            </Btn>
          )}

          {rec.logs?.length > 0 && (
            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: "1px solid var(--sep)",
              }}
            >
              <p
                style={{
                  margin: "0 0 8px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--label)",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Activity size={12} />
                Riwayat
              </p>
              <div
                style={{
                  maxHeight: 120,
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                {rec.logs.map((l, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      gap: 7,
                      alignItems: "flex-start",
                    }}
                  >
                    <div
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        background: "var(--fill-1)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 9,
                        fontWeight: 700,
                        flexShrink: 0,
                        color: "var(--label-2)",
                      }}
                    >
                      {l.uname?.[0] || "?"}
                    </div>
                    <div>
                      <p
                        style={{
                          margin: "0 0 1px",
                          fontSize: 11,
                          color: "var(--label)",
                        }}
                      >
                        {l.message}
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 9,
                          color: "var(--label-3)",
                        }}
                      >
                        {fmtDateTime(l.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════
// TAB: MACHINES
// ═══════════════════════════════════════════════════════════════════
function TabMachines({ isAdmin, canEdit }) {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: "", status: "" });
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [checklisting, setChecklisting] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [viewMode, setViewMode] = useState("grid");
  const isMobile = useMediaQuery("(max-width: 768px)");

  const load = () => {
    setLoading(true);
    const q = new URLSearchParams(
      Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    );
    api("GET", `/maintenance/machines?${q}`)
      .then((d) => {
        setMachines(d.rows || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const doDelete = async () => {
    try {
      await api("DELETE", `/maintenance/machines/${deleteId}`);
      toast.success("Mesin dihapus");
      load();
    } catch (e) {
      toast.error(e.message);
    }
    setDeleteId(null);
  };

  return (
    <div>
      <div className="mnt-toolbar" style={{ marginBottom: 10 }}>
        <div
          className="mnt-search"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flex: isMobile ? "1 1 100%" : 1,
            background: "var(--bg-secondary)",
            border: "1.5px solid var(--sep)",
            borderRadius: "var(--r-md)",
            padding: "6px 10px",
            minWidth: 0,
          }}
        >
          <Search
            size={13}
            style={{ color: "var(--label-3)", flexShrink: 0 }}
          />
          <input
            placeholder="Cari mesin..."
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && load()}
            style={{
              border: "none",
              background: "transparent",
              outline: "none",
              fontSize: 12,
              flex: 1,
              color: "var(--label)",
              minWidth: 0,
              width: "100%",
            }}
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((f) => ({ ...f, status: e.target.value }))
          }
          style={{
            ...inputBase(),
            width: "auto",
            marginBottom: 0,
            padding: "6px 10px",
            fontSize: 12,
            flexShrink: 0,
          }}
        >
          <option value="">Semua</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </select>
        <Btn size="sm" icon={Search} onClick={load}>
          {isMobile ? "" : "Cari"}
        </Btn>
        <Seg
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: "grid", label: "", icon: Grid },
            { value: "list", label: "", icon: List },
          ]}
        />
        {canEdit && (
          <Btn icon={Plus} size="sm" onClick={() => setShowAdd(true)}>
            {isMobile ? "" : "Tambah"}
          </Btn>
        )}
      </div>

      <p style={{ margin: "0 0 8px", fontSize: 11, color: "var(--label-3)" }}>
        {machines.length} mesin
      </p>

      {loading ? (
        <Spinner />
      ) : machines.length === 0 ? (
        <Empty text="Belum ada mesin" icon={Monitor} />
      ) : viewMode === "grid" ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile
              ? "1fr"
              : "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 10,
          }}
        >
          {machines.map((m) => (
            <Card key={m.id} style={{ padding: 14 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: 10,
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: "var(--fill-1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Monitor size={16} style={{ color: "var(--label-2)" }} />
                </div>
                <Chip
                  bg={
                    m.status === "active"
                      ? "var(--fill-green)"
                      : "var(--fill-2)"
                  }
                  text={
                    m.status === "active"
                      ? "var(--ios-green)"
                      : "var(--label-3)"
                  }
                  border="var(--sep)"
                  size="xs"
                >
                  {m.status === "active" ? "Aktif" : "Nonaktif"}
                </Chip>
              </div>
              <p
                style={{
                  margin: "0 0 2px",
                  fontWeight: 700,
                  fontSize: 12,
                  color: "var(--label)",
                }}
              >
                {m.name}
              </p>
              <p
                style={{
                  margin: "0 0 8px",
                  fontSize: 10,
                  color: "var(--label-3)",
                }}
              >
                {m.machine_code}
                {m.location && ` · ${m.location}`}
              </p>
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  fontSize: 10,
                  color: "var(--label-3)",
                  marginBottom: 10,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Calendar size={9} /> {m.schedule_count} jadwal
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Wrench size={9} /> {m.record_count} tugas
                </span>
              </div>
              {m.last_maintenance && (
                <p
                  style={{
                    fontSize: 10,
                    color: "var(--label-3)",
                    margin: "0 0 8px",
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                  }}
                >
                  <Clock size={9} /> Terakhir: {fmtDate(m.last_maintenance)}
                </p>
              )}
              {m.description && (
                <p
                  style={{
                    fontSize: 10,
                    color: "var(--label-3)",
                    margin: "0 0 10px",
                    lineHeight: 1.4,
                    borderTop: "1px solid var(--sep)",
                    paddingTop: 8,
                  }}
                >
                  {m.description}
                </p>
              )}
              <div style={{ display: "flex", gap: 5 }}>
                {canEdit && (
                  <Btn
                    size="xs"
                    variant="secondary"
                    icon={ClipboardList}
                    onClick={() => setChecklisting(m)}
                  >
                    Checklist
                  </Btn>
                )}
                {canEdit && (
                  <Btn
                    size="xs"
                    variant="secondary"
                    icon={Edit}
                    onClick={() => setEditing(m)}
                  >
                    Edit
                  </Btn>
                )}
                {isAdmin && (
                  <Btn
                    size="xs"
                    variant="danger"
                    icon={Trash2}
                    onClick={() => setDeleteId(m.id)}
                  />
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card style={{ overflow: "hidden" }} hover={false}>
          <div className="scroll-x">
            <table>
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Kode</th>
                  <th>Lokasi</th>
                  <th>Status</th>
                  <th>Jadwal</th>
                  <th>Tugas</th>
                  <th>Terakhir</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {machines.map((m) => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 600 }}>{m.name}</td>
                    <td>
                      <Chip
                        bg="var(--fill-1)"
                        text="var(--label-2)"
                        border="var(--sep)"
                        size="xs"
                      >
                        {m.machine_code}
                      </Chip>
                    </td>
                    <td style={{ color: "var(--label-3)", fontSize: 11 }}>
                      {m.location || "—"}
                    </td>
                    <td>
                      <Chip
                        bg={
                          m.status === "active"
                            ? "var(--fill-green)"
                            : "var(--fill-2)"
                        }
                        text={
                          m.status === "active"
                            ? "var(--ios-green)"
                            : "var(--label-3)"
                        }
                        border="var(--sep)"
                        size="xs"
                      >
                        {m.status === "active" ? "Aktif" : "Nonaktif"}
                      </Chip>
                    </td>
                    <td style={{ fontSize: 11 }}>{m.schedule_count}</td>
                    <td style={{ fontSize: 11 }}>{m.record_count}</td>
                    <td style={{ fontSize: 11, color: "var(--label-3)" }}>
                      {fmtDate(m.last_maintenance)}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 3 }}>
                        {canEdit && (
                          <Btn
                            size="xs"
                            variant="secondary"
                            icon={ClipboardList}
                            onClick={() => setChecklisting(m)}
                          />
                        )}
                        {canEdit && (
                          <Btn
                            size="xs"
                            variant="secondary"
                            icon={Edit}
                            onClick={() => setEditing(m)}
                          />
                        )}
                        {isAdmin && (
                          <Btn
                            size="xs"
                            variant="danger"
                            icon={Trash2}
                            onClick={() => setDeleteId(m.id)}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {(showAdd || editing) && (
        <MachineForm
          machine={editing}
          onClose={() => {
            setShowAdd(false);
            setEditing(null);
          }}
          onSuccess={(msg) => {
            setShowAdd(false);
            setEditing(null);
            load();
            toast.success(msg);
          }}
        />
      )}
      {checklisting && (
        <MachineChecklistsModal
          machine={checklisting}
          onClose={() => setChecklisting(null)}
        />
      )}
      <Confirm
        open={!!deleteId}
        title="Hapus Mesin?"
        msg="Semua jadwal & tugas terkait akan terpengaruh."
        onOk={doDelete}
        onCancel={() => setDeleteId(null)}
        danger
      />
    </div>
  );
}

function MachineForm({ machine, onClose, onSuccess }) {
  const [form, setForm] = useState({
    name: machine?.name || "",
    machine_code: machine?.machine_code || "",
    location: machine?.location || "",
    description: machine?.description || "",
    status: machine?.status || "active",
  });
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!form.name || !form.machine_code) {
      toast.error("Nama dan kode wajib");
      return;
    }
    setLoading(true);
    try {
      if (machine)
        await api("PUT", `/maintenance/machines/${machine.id}`, form);
      else await api("POST", "/maintenance/machines", form);
      onSuccess(machine ? "Mesin diperbarui" : "Mesin ditambahkan");
    } catch (e) {
      toast.error(e.message);
      setLoading(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={machine ? "Edit Mesin" : "Tambah Mesin"}
      icon={machine ? Edit : Plus}
    >
      <Inp
        label="Nama Mesin"
        required
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
      />
      <Inp
        label="Kode Mesin"
        required
        value={form.machine_code}
        onChange={(e) =>
          setForm((f) => ({ ...f, machine_code: e.target.value }))
        }
      />
      <Inp
        label="Lokasi"
        value={form.location}
        onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
      />
      <Txt
        label="Deskripsi"
        value={form.description}
        onChange={(e) =>
          setForm((f) => ({ ...f, description: e.target.value }))
        }
      />
      {machine && (
        <Sel
          label="Status"
          value={form.status}
          onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </Sel>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
        <Btn variant="secondary" onClick={onClose}>
          Batal
        </Btn>
        <Btn loading={loading} icon={Save} onClick={submit}>
          Simpan
        </Btn>
      </div>
    </Modal>
  );
}

function MachineChecklistsModal({ machine, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("GET", `/maintenance/machines/${machine.id}/checklists`)
      .then((r) => setItems(Array.isArray(r) ? r : r.rows || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [machine.id]);

  const save = async () => {
    setSaving(true);
    try {
      await api("POST", `/maintenance/machines/${machine.id}/checklists`, {
        checklists: items,
      });
      toast.success("Checklist disimpan");
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const addItem = () => setItems([...items, { item_name: "", is_required: 0 }]);

  return (
    <Modal
      open
      onClose={onClose}
      title={`Checklist: ${machine.name}`}
      icon={ClipboardList}
    >
      {loading ? (
        <Spinner />
      ) : (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ maxHeight: 300, overflowY: "auto", marginBottom: 12 }}>
            {items.length === 0 && (
              <p style={{ fontSize: 11, color: "var(--label-3)" }}>
                Belum ada checklist.
              </p>
            )}
            {items.map((it, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 6,
                  marginBottom: 8,
                  alignItems: "center",
                }}
              >
                <input
                  type="text"
                  style={{
                    flex: 1,
                    fontSize: 12,
                    padding: "6px 10px",
                    borderRadius: "var(--r-md)",
                    border: "1px solid var(--sep)",
                    background: "var(--bg-p)",
                    color: "var(--label)",
                  }}
                  value={it.item_name}
                  placeholder="Nama item"
                  onChange={(e) => {
                    const n = [...items];
                    n[i].item_name = e.target.value;
                    setItems(n);
                  }}
                />
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 11,
                    color: "var(--label)",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={!!it.is_required}
                    onChange={(e) => {
                      const n = [...items];
                      n[i].is_required = e.target.checked ? 1 : 0;
                      setItems(n);
                    }}
                    style={{ accentColor: "var(--accent)" }}
                  />{" "}
                  Wajib
                </label>
                <button
                  onClick={() => setItems(items.filter((_, idx) => idx !== i))}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--ios-red)",
                    cursor: "pointer",
                    padding: 4,
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
          <Btn
            size="sm"
            variant="secondary"
            icon={Plus}
            onClick={addItem}
            style={{ alignSelf: "flex-start", marginBottom: 16 }}
          >
            Tambah Item
          </Btn>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
            <Btn variant="secondary" onClick={onClose}>
              Batal
            </Btn>
            <Btn loading={saving} icon={Save} onClick={save}>
              Simpan
            </Btn>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════
// TAB: SCHEDULES
// ═══════════════════════════════════════════════════════════════════
function TabSchedules({ isAdmin, canEdit }) {
  const [schedules, setSchedules] = useState([]);
  const [machines, setMachines] = useState([]);
  const [personnel, setPersonnel] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    machine_id: "",
    status: "",
    pic_user_id: "",
    from: "",
    to: "",
  });
  const [showFilter, setShowFilter] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [viewMode, setViewMode] = useState("timeline");
  const isMobile = useMediaQuery("(max-width: 768px)");

  const load = () => {
    setLoading(true);
    const q = new URLSearchParams(
      Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    );
    Promise.all([
      api("GET", `/maintenance/schedules?${q}`),
      api("GET", "/maintenance/machines"),
      api("GET", "/maintenance/personnel"),
    ])
      .then(([s, m, p]) => {
        setSchedules(s.rows || []);
        setMachines(m.rows || m || []);
        setPersonnel(Array.isArray(p) ? p : p.rows || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const doDelete = async () => {
    try {
      await api("DELETE", `/maintenance/schedules/${deleteId}`);
      toast.success("Jadwal dihapus");
      load();
    } catch (e) {
      toast.error(e.message);
    }
    setDeleteId(null);
  };

  const timelineMonths = schedules.reduce((acc, s) => {
    const ym = s.start_date?.slice(0, 7);
    if (!acc[ym]) acc[ym] = [];
    acc[ym].push(s);
    return acc;
  }, {});

  const SchStatus = ({ s }) => <StatusChip s={s.status || "scheduled"} />;

  return (
    <div>
      <div className="mnt-toolbar" style={{ marginBottom: 10 }}>
        <Seg
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: "list", label: "", icon: List },
            { value: "timeline", label: "", icon: GitBranch },
          ]}
        />
        <Btn
          variant="secondary"
          icon={Filter}
          size="sm"
          onClick={() => setShowFilter(!showFilter)}
        >
          {isMobile ? "" : "Filter"}
        </Btn>
        <div style={{ flex: 1 }} />
        {canEdit && (
          <Btn icon={Plus} size="sm" onClick={() => setShowAdd(true)}>
            {isMobile ? "" : "Tambah"}
          </Btn>
        )}
      </div>

      {showFilter &&
        (isMobile ? (
          <div
            className="mnt-filter-overlay"
            onClick={() => setShowFilter(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,.45)",
              zIndex: 999,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
            }}
          >
            <div
              className="mnt-filter-sheet"
              onClick={(e) => e.stopPropagation()}
              style={{
                background: "var(--bg-secondary)",
                borderRadius: "16px 16px 0 0",
                width: "100%",
                maxHeight: "70vh",
                overflowY: "auto",
                padding: "14px 16px 24px",
                borderTop: "1px solid var(--sep)",
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 4,
                  background: "var(--fill-2)",
                  margin: "0 auto 14px",
                }}
              />
              <p
                style={{
                  margin: "0 0 12px",
                  fontWeight: 700,
                  fontSize: 14,
                  color: "var(--label)",
                }}
              >
                Filter Jadwal
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <Sel
                  label="Mesin"
                  value={filters.machine_id}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, machine_id: e.target.value }))
                  }
                >
                  <option value="">Semua Mesin</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Sel>
                <Sel
                  label="Status"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, status: e.target.value }))
                  }
                >
                  <option value="">Semua</option>
                  <option value="scheduled">Terjadwal</option>
                  <option value="in_progress">Progress</option>
                  <option value="done">Selesai</option>
                  <option value="cancelled">Batal</option>
                </Sel>
                <Sel
                  label="PIC"
                  value={filters.pic_user_id}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, pic_user_id: e.target.value }))
                  }
                >
                  <option value="">Semua PIC</option>
                  {personnel.map((p) => (
                    <option key={p.user_id} value={p.user_id}>
                      {p.name}
                    </option>
                  ))}
                </Sel>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 8,
                  }}
                >
                  <Inp
                    label="Dari"
                    type="date"
                    value={filters.from}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, from: e.target.value }))
                    }
                  />
                  <Inp
                    label="Sampai"
                    type="date"
                    value={filters.to}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, to: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <Btn
                  variant="secondary"
                  size="sm"
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() =>
                    setFilters({
                      machine_id: "",
                      status: "",
                      pic_user_id: "",
                      from: "",
                      to: "",
                    })
                  }
                >
                  Reset
                </Btn>
                <Btn
                  size="sm"
                  icon={Search}
                  style={{ flex: 1, justifyContent: "center" }}
                  onClick={() => {
                    load();
                    setShowFilter(false);
                  }}
                >
                  Cari
                </Btn>
              </div>
            </div>
          </div>
        ) : (
          <Card style={{ padding: 10, marginBottom: 10 }} hover={false}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                gap: 8,
                alignItems: "end",
              }}
            >
              <Sel
                label="Mesin"
                value={filters.machine_id}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, machine_id: e.target.value }))
                }
              >
                <option value="">Semua Mesin</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Sel>
              <Sel
                label="Status"
                value={filters.status}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, status: e.target.value }))
                }
              >
                <option value="">Semua</option>
                <option value="scheduled">Terjadwal</option>
                <option value="in_progress">Progress</option>
                <option value="done">Selesai</option>
                <option value="cancelled">Batal</option>
              </Sel>
              <Sel
                label="PIC"
                value={filters.pic_user_id}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, pic_user_id: e.target.value }))
                }
              >
                <option value="">Semua PIC</option>
                {personnel.map((p) => (
                  <option key={p.user_id} value={p.user_id}>
                    {p.name}
                  </option>
                ))}
              </Sel>
              <Inp
                label="Dari"
                type="date"
                value={filters.from}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, from: e.target.value }))
                }
              />
              <Inp
                label="Sampai"
                type="date"
                value={filters.to}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, to: e.target.value }))
                }
              />
              <div style={{ display: "flex", gap: 4, alignItems: "flex-end" }}>
                <Btn
                  size="sm"
                  icon={Search}
                  onClick={load}
                  style={{ flex: 1, justifyContent: "center" }}
                >
                  Cari
                </Btn>
                <Btn
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setFilters({
                      machine_id: "",
                      status: "",
                      pic_user_id: "",
                      from: "",
                      to: "",
                    })
                  }
                >
                  Reset
                </Btn>
              </div>
            </div>
          </Card>
        ))}

      <p style={{ margin: "0 0 8px", fontSize: 11, color: "var(--label-3)" }}>
        {schedules.length} jadwal
      </p>

      {loading ? (
        <Spinner />
      ) : schedules.length === 0 ? (
        <Empty text="Belum ada jadwal" icon={Calendar} />
      ) : viewMode === "list" ? (
        <Card style={{ overflow: "hidden" }} hover={false}>
          <div className="scroll-x">
            <table>
              <thead>
                <tr>
                  <th>Mesin</th>
                  <th>Tgl Mulai</th>
                  <th className="hide-mobile">Tgl Selesai</th>
                  <th>PIC</th>
                  <th>Status</th>
                  <th>Tugas</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {schedules.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <p
                        style={{
                          margin: "0 0 1px",
                          fontWeight: 600,
                          fontSize: 12,
                        }}
                      >
                        {s.machine_name}
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 10,
                          color: "var(--label-3)",
                        }}
                      >
                        {s.machine_code}
                      </p>
                    </td>
                    <td style={{ fontSize: 11 }}>{fmtDate(s.start_date)}</td>
                    <td className="hide-mobile" style={{ fontSize: 11 }}>
                      {s.end_date !== s.start_date ? fmtDate(s.end_date) : "—"}
                    </td>
                    <td style={{ fontSize: 11 }}>{s.pic_name || "—"}</td>
                    <td>
                      <SchStatus s={s} />
                    </td>
                    <td style={{ fontSize: 11 }}>{s.record_count}</td>
                    <td>
                      <div style={{ display: "flex", gap: 3 }}>
                        {canEdit && (
                          <Btn
                            size="xs"
                            variant="secondary"
                            icon={Edit}
                            onClick={() => setEditing(s)}
                          />
                        )}
                        {isAdmin && (
                          <Btn
                            size="xs"
                            variant="danger"
                            icon={Trash2}
                            onClick={() => setDeleteId(s.id)}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div>
          {Object.entries(timelineMonths)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([ym, items]) => (
              <div key={ym} style={{ marginBottom: 20 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <div
                    style={{
                      background: "var(--label)",
                      color: "var(--bg-primary)",
                      borderRadius: "var(--r-md)",
                      padding: "3px 10px",
                      fontSize: 11,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {new Date(ym + "-01").toLocaleDateString("id-ID", {
                      month: "long",
                      year: "numeric",
                    })}
                  </div>
                  <div
                    style={{ flex: 1, height: 1, background: "var(--sep)" }}
                  />
                  <Chip
                    bg="var(--fill-1)"
                    text="var(--label-2)"
                    border="var(--sep)"
                    size="xs"
                  >
                    {items.length} jadwal
                  </Chip>
                </div>
                <div style={{ position: "relative", paddingLeft: 16 }}>
                  <div
                    style={{
                      position: "absolute",
                      left: 5,
                      top: 0,
                      bottom: 0,
                      width: 2,
                      background: "var(--sep)",
                    }}
                  />
                  {items.map((s) => {
                    const isPast = new Date(s.start_date) < new Date();
                    const accent =
                      STATUS[s.status]?.text ||
                      (isPast ? "var(--ios-red)" : "var(--ios-yellow)");
                    return (
                      <div
                        key={s.id}
                        style={{ position: "relative", marginBottom: 8 }}
                      >
                        <div
                          style={{
                            position: "absolute",
                            left: -13,
                            top: 11,
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: accent,
                            border: "2px solid var(--bg-secondary)",
                          }}
                        />
                        <Card
                          style={{
                            padding: 12,
                            borderLeft: `3px solid ${accent}`,
                            borderRadius: "0 var(--r-lg) var(--r-lg) 0",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <div>
                              <p
                                style={{
                                  margin: "0 0 3px",
                                  fontWeight: 700,
                                  fontSize: 12,
                                  color: "var(--label)",
                                }}
                              >
                                {s.machine_name}{" "}
                                <span
                                  style={{
                                    color: "var(--label-3)",
                                    fontWeight: 400,
                                    fontSize: 11,
                                  }}
                                >
                                  ({s.machine_code})
                                </span>
                              </p>
                              <p
                                style={{
                                  margin: 0,
                                  fontSize: 10,
                                  color: "var(--label-3)",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 5,
                                  flexWrap: "wrap",
                                }}
                              >
                                <span>
                                  {fmtDate(s.start_date)}
                                  {s.end_date !== s.start_date &&
                                    ` → ${fmtDate(s.end_date)}`}
                                </span>
                                {s.pic_name && <span>· {s.pic_name}</span>}
                                {s.record_count > 0 && (
                                  <span>· {s.record_count} tugas</span>
                                )}
                              </p>
                              {s.notes && (
                                <p
                                  style={{
                                    margin: "3px 0 0",
                                    fontSize: 10,
                                    color: "var(--label-3)",
                                  }}
                                >
                                  {s.notes}
                                </p>
                              )}
                            </div>
                            <div
                              style={{
                                display: "flex",
                                gap: 4,
                                alignItems: "center",
                                flexShrink: 0,
                              }}
                            >
                              <SchStatus s={s} />
                              {canEdit && (
                                <Btn
                                  size="xs"
                                  variant="secondary"
                                  icon={Edit}
                                  onClick={() => setEditing(s)}
                                />
                              )}
                              {isAdmin && (
                                <Btn
                                  size="xs"
                                  variant="danger"
                                  icon={Trash2}
                                  onClick={() => setDeleteId(s.id)}
                                />
                              )}
                            </div>
                          </div>
                        </Card>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}

      {(showAdd || editing) && (
        <ScheduleForm
          machines={machines}
          personnel={personnel}
          schedule={editing}
          onClose={() => {
            setShowAdd(false);
            setEditing(null);
          }}
          onSuccess={(msg) => {
            setShowAdd(false);
            setEditing(null);
            load();
            toast.success(msg);
          }}
        />
      )}
      <Confirm
        open={!!deleteId}
        title="Hapus Jadwal?"
        msg="Jadwal akan dihapus permanen."
        onOk={doDelete}
        onCancel={() => setDeleteId(null)}
        danger
      />
    </div>
  );
}

function ScheduleForm({ machines, personnel, schedule, onClose, onSuccess }) {
  const [form, setForm] = useState({
    machine_id: schedule?.machine_id || "",
    start_date: schedule?.start_date || "",
    end_date: schedule?.end_date || "",
    notes: schedule?.notes || "",
    pic_user_id: schedule?.pic_user_id || "",
    status: schedule?.status || "scheduled",
  });
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!form.machine_id || !form.start_date) {
      toast.error("Mesin dan tanggal mulai wajib");
      return;
    }
    if (form.end_date && form.end_date < form.start_date) {
      toast.error("Tanggal selesai tidak boleh sebelum mulai");
      return;
    }
    setLoading(true);
    try {
      const payload = { ...form, end_date: form.end_date || form.start_date };
      if (schedule)
        await api("PUT", `/maintenance/schedules/${schedule.id}`, payload);
      else await api("POST", "/maintenance/schedules", payload);
      onSuccess(schedule ? "Jadwal diperbarui" : "Jadwal ditambahkan");
    } catch (e) {
      toast.error(e.message);
      setLoading(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={schedule ? "Edit Jadwal" : "Tambah Jadwal"}
      icon={Calendar}
    >
      <Sel
        label="Mesin"
        required
        value={form.machine_id}
        onChange={(e) => setForm((f) => ({ ...f, machine_id: e.target.value }))}
      >
        <option value="">Pilih Mesin</option>
        {machines
          .filter((m) => m.status === "active")
          .map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.machine_code})
            </option>
          ))}
      </Sel>
      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
        className="grid-2"
      >
        <Inp
          label="Tanggal Mulai"
          required
          type="date"
          value={form.start_date}
          onChange={(e) =>
            setForm((f) => ({ ...f, start_date: e.target.value }))
          }
        />
        <Inp
          label="Tanggal Selesai"
          type="date"
          value={form.end_date}
          onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
        />
      </div>
      <Sel
        label="PIC"
        value={form.pic_user_id}
        onChange={(e) =>
          setForm((f) => ({ ...f, pic_user_id: e.target.value }))
        }
      >
        <option value="">Pilih PIC</option>
        {personnel.map((p) => (
          <option key={p.user_id} value={p.user_id}>
            {p.name} ({p.role})
          </option>
        ))}
      </Sel>
      {schedule && (
        <Sel
          label="Status"
          value={form.status}
          onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="scheduled">Terjadwal</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Selesai</option>
          <option value="cancelled">Batal</option>
        </Sel>
      )}
      <Txt
        label="Catatan"
        value={form.notes}
        onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
      />
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
        <Btn variant="secondary" onClick={onClose}>
          Batal
        </Btn>
        <Btn loading={loading} icon={Save} onClick={submit}>
          Simpan
        </Btn>
      </div>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════
// TAB: SHIFT CALENDAR
// ═══════════════════════════════════════════════════════════════════
function TabShiftCalendar() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState(null);
  const isMobile = useMediaQuery("(max-width: 768px)");

  useEffect(() => {
    setLoading(true);
    api("GET", "/maintenance/shift-calendar")
      .then((rows) => {
        setData(rows);
        setLoading(false);
      })
      .catch(() => {
        setData([]);
        setLoading(false);
      });
  }, [currentMonth]);

  const { year, month } = currentMonth;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = new Date(year, month, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const calMap = {};
  data.forEach((row) => {
    if (!row.date_shift || !row.shfgroup) return;
    const [datePart, shift] = row.date_shift.split("-");
    if (!datePart || !shift) return;
    const [d, m, y] = datePart.split("/");
    const key = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    if (!calMap[key]) calMap[key] = [];
    calMap[key].push({ group: row.shfgroup, shift });
  });

  const GC = {
    A: {
      bg: "var(--fill-blue)",
      text: "var(--ios-blue)",
      border: "var(--sep)",
    },
    B: {
      bg: "var(--fill-green)",
      text: "var(--ios-green)",
      border: "var(--sep)",
    },
    C: {
      bg: "var(--fill-yellow)",
      text: "var(--ios-yellow)",
      border: "var(--sep)",
    },
    D: { bg: "var(--fill-1)", text: "var(--label-2)", border: "var(--sep)" },
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          marginBottom: 12,
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 3,
            background: "var(--fill-1)",
            borderRadius: "var(--r-lg)",
            padding: 3,
            border: "1px solid var(--sep)",
          }}
        >
          <button
            onClick={() =>
              setCurrentMonth((p) => {
                const d = new Date(p.year, p.month - 1);
                return { year: d.getFullYear(), month: d.getMonth() };
              })
            }
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "var(--label-2)",
              display: "flex",
              alignItems: "center",
              padding: "3px",
            }}
          >
            <ChevronLeft size={14} />
          </button>
          <span
            style={{
              fontWeight: 700,
              fontSize: 13,
              minWidth: 120,
              textAlign: "center",
              color: "var(--label)",
            }}
          >
            {monthName}
          </span>
          <button
            onClick={() =>
              setCurrentMonth((p) => {
                const d = new Date(p.year, p.month + 1);
                return { year: d.getFullYear(), month: d.getMonth() };
              })
            }
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "var(--label-2)",
              display: "flex",
              alignItems: "center",
              padding: "3px",
            }}
          >
            <ChevronRight size={14} />
          </button>
          <Btn
            size="xs"
            variant="secondary"
            onClick={() =>
              setCurrentMonth({
                year: new Date().getFullYear(),
                month: new Date().getMonth(),
              })
            }
          >
            Hari Ini
          </Btn>
        </div>
        <div
          style={{
            display: "flex",
            gap: 4,
            flexWrap: "wrap",
            marginLeft: "auto",
          }}
        >
          {Object.entries(GC).map(([g, c]) => (
            <span
              key={g}
              style={{
                fontSize: 9,
                fontWeight: 600,
                color: c.text,
                display: "flex",
                alignItems: "center",
                gap: 2,
              }}
            >
              <span
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  background: c.text,
                }}
              />
              Grup {g}
            </span>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <>
          <Card style={{ overflow: "hidden" }} hover={false}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7, 1fr)",
                borderBottom: "1px solid var(--sep)",
              }}
            >
              {DAYS.map((d, i) => (
                <div
                  key={d}
                  style={{
                    textAlign: "center",
                    padding: "6px 2px",
                    fontSize: 9,
                    fontWeight: 700,
                    color:
                      i === 0 || i === 6 ? "var(--ios-red)" : "var(--label-3)",
                    textTransform: "uppercase",
                    letterSpacing: ".4px",
                  }}
                >
                  {d}
                </div>
              ))}
            </div>
            <div
              style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}
            >
              {Array.from({ length: firstDay }).map((_, i) => (
                <div
                  key={`e${i}`}
                  style={{
                    borderRight: "1px solid var(--sep)",
                    borderBottom: "1px solid var(--sep)",
                    minHeight: isMobile ? 45 : 60,
                  }}
                />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
                const entries = calMap[dateStr] || [];
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                const isWeekend = [0, 6].includes(new Date(dateStr).getDay());
                const byShift = {};
                entries.forEach((e) => {
                  if (!byShift[e.shift]) byShift[e.shift] = [];
                  byShift[e.shift].push(e.group);
                });

                return (
                  <div
                    key={dayNum}
                    onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                    style={{
                      minHeight: isMobile ? 45 : 60,
                      padding: "3px 2px",
                      cursor: "pointer",
                      background: isSelected
                        ? "var(--fill-1)"
                        : isWeekend
                          ? "var(--fill-1)"
                          : "var(--bg-secondary)",
                      borderRight: "1px solid var(--sep)",
                      borderBottom: "1px solid var(--sep)",
                    }}
                  >
                    <div style={{ textAlign: "right", marginBottom: 1 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: isToday ? 800 : 500,
                          background: isToday ? "var(--label)" : "transparent",
                          color: isToday
                            ? "var(--bg-primary)"
                            : isWeekend
                              ? "var(--ios-red)"
                              : "var(--label-2)",
                          borderRadius: "50%",
                          width: 18,
                          height: 18,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {dayNum}
                      </span>
                    </div>
                    {["I", "II", "III"].map((sh) => {
                      const groups = byShift[sh] || [];
                      if (!groups.length) return null;
                      return (
                        <div
                          key={sh}
                          style={{
                            marginBottom: 1,
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            style={{
                              fontSize: 6,
                              color: "var(--label-3)",
                              fontWeight: 700,
                              minWidth: 8,
                            }}
                          >
                            S{sh}
                          </span>
                          {groups.sort().map((g) => {
                            const gc = GC[g] || {};
                            return (
                              <span
                                key={g}
                                style={{
                                  fontSize: 7,
                                  padding: "0px 2px",
                                  borderRadius: 2,
                                  background: gc.bg,
                                  color: gc.text,
                                  border: `1px solid ${gc.border}`,
                                  fontWeight: 700,
                                }}
                              >
                                {g}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </Card>

          {selectedDate &&
            (() => {
              const entries = calMap[selectedDate] || [];
              const dateLabel = new Date(
                selectedDate + "T00:00:00",
              ).toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              });
              const byShift = {};
              entries.forEach((e) => {
                if (!byShift[e.shift]) byShift[e.shift] = [];
                byShift[e.shift].push(e.group);
              });
              return (
                <Card style={{ marginTop: 12, padding: 14 }} hover={false}>
                  <p
                    style={{
                      margin: "0 0 12px",
                      fontWeight: 700,
                      fontSize: 12,
                      color: "var(--label)",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <CalendarDays size={13} style={{ color: "var(--label)" }} />{" "}
                    {dateLabel}
                  </p>
                  {entries.length === 0 ? (
                    <p
                      style={{
                        color: "var(--label-3)",
                        fontSize: 12,
                        margin: 0,
                      }}
                    >
                      Tidak ada data shift
                    </p>
                  ) : (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: isMobile
                          ? "1fr"
                          : "repeat(3, 1fr)",
                        gap: 8,
                      }}
                    >
                      {["I", "II", "III"].map((sh) => {
                        const groups = (byShift[sh] || []).sort();
                        return (
                          <div
                            key={sh}
                            style={{
                              borderRadius: "var(--r-lg)",
                              padding: 10,
                              background: "var(--fill-1)",
                              border: "1px solid var(--sep)",
                            }}
                          >
                            <p
                              style={{
                                margin: "0 0 8px",
                                fontSize: 10,
                                fontWeight: 700,
                                color: "var(--label-2)",
                                textTransform: "uppercase",
                                letterSpacing: ".4px",
                              }}
                            >
                              Shift {sh}
                            </p>
                            {groups.length === 0 ? (
                              <p
                                style={{
                                  fontSize: 11,
                                  color: "var(--label-3)",
                                  margin: 0,
                                }}
                              >
                                Tidak ada
                              </p>
                            ) : (
                              <div
                                style={{
                                  display: "flex",
                                  gap: 4,
                                  flexWrap: "wrap",
                                }}
                              >
                                {groups.map((g) => {
                                  const gc = GC[g] || {};
                                  return (
                                    <span
                                      key={g}
                                      style={{
                                        background: gc.bg,
                                        color: gc.text,
                                        border: `1.5px solid ${gc.border}`,
                                        borderRadius: 6,
                                        padding: "3px 10px",
                                        fontSize: 12,
                                        fontWeight: 800,
                                      }}
                                    >
                                      Grup {g}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>
              );
            })()}

          <Card style={{ marginTop: 12, padding: 14 }} hover={false}>
            <p
              style={{
                margin: "0 0 10px",
                fontWeight: 700,
                fontSize: 12,
                color: "var(--label)",
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <BarChart2 size={13} style={{ color: "var(--label)" }} />{" "}
              Ringkasan Shift Bulan Ini
            </p>
            <div className="scroll-x">
              <table>
                <thead>
                  <tr>
                    <th>Grup</th>
                    {["I", "II", "III"].map((s) => (
                      <th key={s} style={{ textAlign: "center" }}>
                        Shift {s}
                      </th>
                    ))}
                    <th style={{ textAlign: "center" }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {["A", "B", "C", "D"].map((g) => {
                    const gc = GC[g];
                    const counts = {};
                    let total = 0;
                    Object.entries(calMap).forEach(([date, entries]) => {
                      if (
                        date.slice(0, 7) !==
                        `${year}-${String(month + 1).padStart(2, "0")}`
                      )
                        return;
                      entries
                        .filter((e) => e.group === g)
                        .forEach((e) => {
                          counts[e.shift] = (counts[e.shift] || 0) + 1;
                          total++;
                        });
                    });
                    return (
                      <tr key={g}>
                        <td>
                          <Chip
                            bg={gc.bg}
                            text={gc.text}
                            border={gc.border}
                            size="xs"
                          >
                            Grup {g}
                          </Chip>
                        </td>
                        {["I", "II", "III"].map((s) => (
                          <td
                            key={s}
                            style={{ textAlign: "center", fontWeight: 600 }}
                          >
                            {counts[s] || (
                              <span style={{ color: "var(--label-3)" }}>0</span>
                            )}
                          </td>
                        ))}
                        <td style={{ textAlign: "center" }}>
                          <Chip
                            bg="var(--fill-1)"
                            text="var(--label-2)"
                            border="var(--sep)"
                            size="xs"
                          >
                            {total}
                          </Chip>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// TAB: PERSONNEL
// ═══════════════════════════════════════════════════════════════════
function TabPersonnel() {
  const [personnel, setPersonnel] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [editingRole, setEditingRole] = useState(null);
  const [searchQ, setSearchQ] = useState("");
  const isMobile = useMediaQuery("(max-width: 768px)");

  const load = () => {
    setLoading(true);
    Promise.all([
      api("GET", "/maintenance/personnel"),
      api("GET", "/maintenance/users"),
    ])
      .then(([p, u]) => {
        setPersonnel(p);
        setAllUsers(u);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const doDelete = async () => {
    try {
      await api("DELETE", `/maintenance/personnel/${deleteId}`);
      toast.success("Personil dihapus");
      load();
    } catch (e) {
      toast.error(e.message);
    }
    setDeleteId(null);
  };

  const updateRole = async (userId, newRole) => {
    try {
      await api("PUT", `/maintenance/personnel/${userId}/role`, {
        role: newRole,
      });
      toast.success("Role diperbarui");
      load();
      setEditingRole(null);
    } catch (e) {
      toast.error(e.message);
    }
  };

  const personnelIds = new Set(personnel.map((p) => p.user_id));
  const unassigned = allUsers.filter(
    (u) =>
      !personnelIds.has(u.id) &&
      (u.name.toLowerCase().includes(searchQ.toLowerCase()) || !searchQ),
  );

  const ROLE_INFO = {
    viewer: ["Melihat data", "Tidak bisa input"],
    editor: ["Melihat & input data", "Edit tugas", "Kelola mesin & jadwal"],
    "4g3s": [
      "Input & edit tugas",
      "CRUD handling & maintenance",
      "Tidak kelola mesin/jadwal",
    ],
    admin: ["Akses penuh", "Hapus data", "Kelola personil"],
  };
  const ROLE_COLOR = {
    admin: "var(--ios-red)",
    editor: "var(--ios-blue)",
    "4g3s": "var(--label-2)",
    viewer: "var(--label-3)",
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 14,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h3
            style={{
              margin: "0 0 2px",
              fontWeight: 700,
              fontSize: "0.85rem",
              color: "var(--label)",
            }}
          >
            Manajemen Personil
          </h3>
          <p style={{ margin: 0, fontSize: 11, color: "var(--label-2)" }}>
            User dengan akses modul maintenance
          </p>
        </div>
        <div style={{ flex: 1 }} />
        <Btn icon={Plus} size="sm" onClick={() => setShowAdd(true)}>
          Tambah Personil
        </Btn>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile
            ? "1fr"
            : "repeat(auto-fill, minmax(160px, 1fr))",
          gap: 8,
          marginBottom: 16,
        }}
      >
        {Object.entries(ROLE_INFO).map(([role, perms]) => (
          <Card
            key={role}
            style={{
              padding: 12,
              borderTop: `2.5px solid ${ROLE_COLOR[role]}`,
            }}
            hover={false}
          >
            <div style={{ marginBottom: 6 }}>
              <RoleChip r={role} />
            </div>
            {perms.map((p) => (
              <div
                key={p}
                style={{
                  display: "flex",
                  gap: 3,
                  alignItems: "flex-start",
                  marginBottom: 2,
                }}
              >
                <Check
                  size={9}
                  style={{
                    color: "var(--ios-green)",
                    marginTop: 1,
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 10, color: "var(--label-3)" }}>
                  {p}
                </span>
              </div>
            ))}
          </Card>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : personnel.length === 0 ? (
        <Empty text="Belum ada personil" icon={Users} />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {personnel.map((p) => (
            <Card
              key={p.user_id}
              style={{ padding: "10px 14px" }}
              hover={false}
            >
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "var(--fill-2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: 13,
                    color: "var(--label-2)",
                    flexShrink: 0,
                    border: "1px solid var(--sep)",
                  }}
                >
                  {p.name[0]}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      margin: "0 0 1px",
                      fontWeight: 700,
                      fontSize: 12,
                      color: "var(--label)",
                    }}
                  >
                    {p.name}
                  </p>
                  <p
                    style={{ margin: 0, fontSize: 10, color: "var(--label-3)" }}
                  >
                    {p.nip || "—"} · {p.email || p.user_role}
                  </p>
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: 4,
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  {editingRole === p.user_id ? (
                    <div
                      style={{
                        display: "flex",
                        gap: 3,
                        flexWrap: "wrap",
                        alignItems: "center",
                      }}
                    >
                      {["viewer", "editor", "4g3s", "admin"].map((r) => (
                        <button
                          key={r}
                          onClick={() => updateRole(p.user_id, r)}
                          style={{
                            border: `1.5px solid ${p.role === r ? ROLE_COLOR[r] : "var(--sep)"}`,
                            borderRadius: "var(--r-md)",
                            padding: "2px 7px",
                            cursor: "pointer",
                            background:
                              p.role === r ? "var(--fill-1)" : "transparent",
                            fontSize: 10,
                            fontWeight: 600,
                            color:
                              p.role === r ? ROLE_COLOR[r] : "var(--label-2)",
                            transition: "all .15s",
                          }}
                        >
                          {r}
                        </button>
                      ))}
                      <button
                        onClick={() => setEditingRole(null)}
                        style={{
                          border: "none",
                          background: "transparent",
                          cursor: "pointer",
                          color: "var(--label-3)",
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <RoleChip r={p.role} />
                      <button
                        onClick={() => setEditingRole(p.user_id)}
                        style={{
                          border: "1px solid var(--sep)",
                          background: "transparent",
                          borderRadius: "var(--r-md)",
                          padding: "2px 7px",
                          cursor: "pointer",
                          fontSize: 10,
                          color: "var(--label-2)",
                        }}
                      >
                        Ubah
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setDeleteId(p.user_id)}
                    style={{
                      border: "none",
                      background: "var(--fill-red)",
                      borderRadius: 6,
                      padding: 5,
                      cursor: "pointer",
                      display: "flex",
                      color: "var(--ios-red)",
                      flexShrink: 0,
                    }}
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {showAdd && (
        <Modal
          open
          onClose={() => setShowAdd(false)}
          title="Tambah Personil"
          icon={Plus}
          size="sm"
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "var(--bg-secondary)",
              border: "1.5px solid var(--sep)",
              borderRadius: "var(--r-md)",
              padding: "6px 10px",
              marginBottom: 10,
            }}
          >
            <Search size={13} style={{ color: "var(--label-3)" }} />
            <input
              placeholder="Cari user..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              style={{
                border: "none",
                background: "transparent",
                outline: "none",
                fontSize: 12,
                flex: 1,
                color: "var(--label)",
              }}
            />
          </div>
          {unassigned.length === 0 ? (
            <Empty text="Semua user sudah terdaftar" icon={Check} />
          ) : (
            <div
              style={{
                maxHeight: 300,
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              {unassigned.map((u) => (
                <div
                  key={u.id}
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    padding: 8,
                    borderRadius: "var(--r-md)",
                    background: "var(--fill-1)",
                    border: "1px solid var(--sep)",
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      background: "var(--fill-2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      flexShrink: 0,
                      color: "var(--label-2)",
                      border: "1px solid var(--sep)",
                    }}
                  >
                    {u.name[0]}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                      style={{
                        margin: "0 0 1px",
                        fontWeight: 600,
                        fontSize: 11,
                        color: "var(--label)",
                      }}
                    >
                      {u.name}
                    </p>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 10,
                        color: "var(--label-3)",
                      }}
                    >
                      {u.nip} · {u.role}
                    </p>
                  </div>
                  <Btn
                    size="xs"
                    icon={Plus}
                    onClick={async () => {
                      try {
                        await api("POST", "/maintenance/personnel", {
                          user_id: u.id,
                          role: "viewer",
                        });
                        toast.success(`${u.name} ditambahkan`);
                        load();
                        setShowAdd(false);
                      } catch (e) {
                        toast.error(e.message);
                      }
                    }}
                  >
                    Tambah
                  </Btn>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
      <Confirm
        open={!!deleteId}
        title="Hapus Personil?"
        msg="User akan kehilangan akses maintenance."
        onOk={doDelete}
        onCancel={() => setDeleteId(null)}
        danger
      />
    </div>
  );
}
