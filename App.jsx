import { useState, useEffect, useRef } from "react";
import { Settings, ChevronLeft, ChevronRight, X, Trash2, ArrowLeft } from "lucide-react";

const PALETTE = [
  { hex: "#E8735F", name: "Corail" },
  { hex: "#E3A72E", name: "Moutarde" },
  { hex: "#2F9E8F", name: "Sarcelle" },
  { hex: "#8B7FD1", name: "Lavande" },
  { hex: "#D97CA6", name: "Rose" },
  { hex: "#4E9BD8", name: "Ciel" },
  { hex: "#8AA84B", name: "Olive" },
  { hex: "#7A4B8A", name: "Prune" },
  { hex: "#C4634A", name: "Brique" },
  { hex: "#3E6C9E", name: "Marine" },
];

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const STORAGE_KEY = "pilulier-state";

function pad(n) {
  return String(n).padStart(2, "0");
}

function dateKey(y, m, d) {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

function uid() {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}

function formatMonth(y, m) {
  const s = new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    year: "numeric",
  }).format(new Date(y, m, 1));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatDay(k) {
  const [y, m, d] = k.split("-").map(Number);
  const s = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(y, m - 1, d));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function App() {
  const [legend, setLegend] = useState([]);
  const [entries, setEntries] = useState({});
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState("calendar");
  const [cursor, setCursor] = useState(() => {
    const t = new Date();
    return { y: t.getFullYear(), m: t.getMonth() };
  });

  const [selectedDate, setSelectedDate] = useState(null);
  const [newColor, setNewColor] = useState(null);
  const [newLabel, setNewLabel] = useState("");

  const firstLoad = useRef(true);

  // LOAD
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setLegend(parsed.legend || []);
        setEntries(parsed.entries || {});
      }
    } catch {}
    setLoading(false);
  }, []);

  // SAVE
  useEffect(() => {
    if (loading) return;
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ legend, entries })
      );
    } catch {}
  }, [legend, entries, loading]);

  const today = new Date();
  const todayKey = dateKey(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const firstDow = (new Date(cursor.y, cursor.m, 1).getDay() + 6) % 7;

  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  while (cells.length % 7 !== 0) cells.push(null);

  function legendById(id) {
    return legend.find((l) => l.id === id);
  }

  function addDot(dateK, legendId) {
    setEntries((prev) => {
      const list = prev[dateK] ? [...prev[dateK]] : [];
      list.push({ id: uid(), legendId });
      return { ...prev, [dateK]: list };
    });
  }

  function changeMonth(delta) {
    setCursor((prev) => {
      let m = prev.m + delta;
      let y = prev.y;

      if (m < 0) {
        m = 11;
        y--;
      }
      if (m > 11) {
        m = 0;
        y++;
      }

      return { y, m };
    });
  }

  function addLegendItem() {
    if (!newColor || !newLabel.trim()) return;

    setLegend((prev) => [
      ...prev,
      { id: uid(), color: newColor, label: newLabel.trim() },
    ]);

    setNewColor(null);
    setNewLabel("");
  }

  const selectedDots = selectedDate
    ? entries[selectedDate] || []
    : [];

  if (loading) {
    return (
      <div style={{ padding: 20 }}>
        Chargement...
      </div>
    );
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Mon pilulier</h1>

      <p>Mois : {formatMonth(cursor.y, cursor.m)}</p>

      <button onClick={() => changeMonth(-1)}>←</button>
      <button onClick={() => changeMonth(1)}>→</button>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 5 }}>
        {WEEKDAYS.map((w) => (
          <div key={w}>{w}</div>
        ))}

        {cells.map((d, i) => {
          if (!d) return <div key={i} />;

          const k = dateKey(cursor.y, cursor.m, d);
          const dots = entries[k] || [];

          return (
            <button
              key={k}
              onClick={() => setSelectedDate(k)}
              style={{
                border: "1px solid #ccc",
                minHeight: 40,
                background: k === todayKey ? "#eee" : "white",
              }}
            >
              {d}
              {dots.length > 0 && " •"}
            </button>
          );
        })}
      </div>

      {selectedDate && (
        <div style={{ marginTop: 20 }}>
          <h3>{formatDay(selectedDate)}</h3>

          {legend.map((l) => (
            <button
              key={l.id}
              onClick={() => addDot(selectedDate, l.id)}
              style={{ marginRight: 5 }}
            >
              {l.label}
            </button>
          ))}

          <div>
            {selectedDots.map((d) => {
              const l = legendById(d.legendId);
              return <div key={d.id}>{l?.label}</div>;
            })}
          </div>

          <button onClick={() => setSelectedDate(null)}>
            fermer
          </button>
        </div>
      )}

      <hr />

      <h3>Ajouter médicament</h3>

      <div style={{ display: "flex", gap: 5 }}>
        {PALETTE.map((c) => (
          <button
            key={c.hex}
            onClick={() => setNewColor(c.hex)}
            style={{
              background: c.hex,
              width: 30,
              height: 30,
              borderRadius: 15,
              border:
                newColor === c.hex ? "2px solid black" : "1px solid #ccc",
            }}
          />
        ))}
      </div>

      <input
        value={newLabel}
        onChange={(e) => setNewLabel(e.target.value)}
        placeholder="Nom"
      />

      <button onClick={addLegendItem}>
        Ajouter
      </button>
    </div>
  );
}