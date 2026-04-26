import { useState, useEffect, useRef } from "react";

// ─── Pour la mise en ligne, remplace ces URLs par tes vraies images uploadées ───
// En attendant, on utilise des images de remplacement similaires en couleur/ambiance
const IMAGES = {
  entrees: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800&q=80",
  plats: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80",
  desserts: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800&q=80",
  epices: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
};

const CATEGORIES = [
  { id: "entrees", label: "Entrées", color: "#e07b39" },
  { id: "plats", label: "Plats", color: "#c0392b" },
  { id: "desserts", label: "Desserts", color: "#1a3a5c" },
  { id: "epices", label: "Épices", color: "#8b1a1a" },
];

function parseIngredient(str) {
  const frac = str.match(/^(\d+)\/(\d+)\s*(.*)/);
  if (frac) return { num: parseInt(frac[1]) / parseInt(frac[2]), rest: frac[3] };
  const match = str.match(/^(\d+([.,]\d+)?)\s*(.*)/);
  if (match) return { num: parseFloat(match[1].replace(",", ".")), rest: match[3] };
  return { num: null, rest: str };
}
function scaleIngredient(str, base, current) {
  if (base === current) return str;
  const { num, rest } = parseIngredient(str);
  if (num === null) return str;
  const scaled = (num * current) / base;
  const display = Number.isInteger(scaled) ? scaled : Math.round(scaled * 100) / 100;
  return `${display} ${rest}`;
}

const SAMPLE = {
  id: "sample-1", category: "epices",
  title: "Poudre Signature Urfa",
  subtitle: "Notes fumées, chocolatées, herbacées et fruitées",
  photo: null, baseQuantity: 1, quantityUnit: "bocal",
  ingredients: ["1 Càs Urfa en morceaux","0.75 Càs Jalapeño vert","0.5 Càs Cheveux d'Ange secs","3 piments Long Noir secs","3 piments Wiki Wiki secs","1 étoile de badiane","1 bâton de cannelle (3 cm)","2.5 ml grains de poivre noir"],
  steps: ["Retire les queues des piments et ouvre-les en deux. Garde toutes les graines.","Torréfie l'Urfa et le Jalapeño 1 min à feu doux. ⏱ 1 min","Torréfie les Cheveux d'Ange, Long Noir et Wiki Wiki 1-2 min. ⏱ 1 min 30","Torréfie la badiane, la cannelle et le poivre 1 min. ⏱ 1 min","Laisse refroidir 10 min. ⏱ 10 min","Mixe par impulsions courtes (3s on / 3s off).","Conserve en bocal hermétique. Repose 24–48h avant de goûter."],
  conseil: "Toujours torréfier à feu très doux. Chaque épice a son propre timing.",
  notes: {
    profil: ["Urfa → fumé, chocolat noir","Jalapeño → fraîcheur herbacée","Cheveux d'Ange → piquant vif","Long Noir → profondeur terreuse","Wiki Wiki → fruité et chaleur"],
    piquant: "Fort mais complexe.",
    utilisation: "Agneau, viandes rouges, aubergines, fromages affinés.",
  },
};

const defaultForm = (cat) => ({
  title: "", subtitle: "", photo: null,
  baseQuantity: cat === "epices" ? 1 : 4,
  quantityUnit: cat === "epices" ? "bocal" : "personnes",
  ingredients: [""], steps: [""], conseil: "",
  notes: { profil: [""], piquant: "", utilisation: "" },
});

export default function App() {
  const [recipes, setRecipes] = useState([]);
  const [view, setView] = useState("home"); // home | section | detail | form | menu
  const [activeCat, setActiveCat] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(defaultForm("entrees"));
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState("");
  const [qty, setQty] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const r = await window.storage.get("nino-v1");
      const list = r ? JSON.parse(r.value) : null;
      setRecipes(list?.length ? list : [SAMPLE]);
      if (!list?.length) await window.storage.set("nino-v1", JSON.stringify([SAMPLE]));
    } catch { setRecipes([SAMPLE]); }
    setLoading(false);
  }

  async function saveRecipes(list) {
    setRecipes(list);
    try {
      await window.storage.set("nino-v1", JSON.stringify(list));
      setSaveStatus("✓ Sauvegardé");
      setTimeout(() => setSaveStatus(""), 2000);
    } catch { setSaveStatus("⚠ Erreur"); }
  }

  function openSection(cat) { setActiveCat(cat); setView("section"); }
  function openDetail(r) { setSelected(r); setQty(r.baseQuantity || 4); setView("detail"); }
  function openNew() { setForm(defaultForm(activeCat.id)); setEditingId(null); setMenuOpen(false); setView("form"); }
  function openEdit(r) {
    setForm({
      title: r.title, subtitle: r.subtitle || "", photo: r.photo || null,
      baseQuantity: r.baseQuantity || 4, quantityUnit: r.quantityUnit || "personnes",
      ingredients: r.ingredients.length ? r.ingredients : [""],
      steps: r.steps.length ? r.steps : [""],
      conseil: r.conseil || "",
      notes: r.notes || { profil: [""], piquant: "", utilisation: "" },
    });
    setEditingId(r.id); setMenuOpen(false); setView("form");
  }

  function handleSave() {
    if (!form.title.trim()) return;
    const recipe = {
      id: editingId || Date.now().toString(), category: activeCat.id,
      title: form.title, subtitle: form.subtitle, photo: form.photo,
      baseQuantity: Number(form.baseQuantity) || 4, quantityUnit: form.quantityUnit,
      ingredients: form.ingredients.filter(i => i.trim()),
      steps: form.steps.filter(s => s.trim()),
      conseil: form.conseil,
      notes: { profil: (form.notes.profil||[]).filter(p=>p.trim()), piquant: form.notes.piquant||"", utilisation: form.notes.utilisation||"" },
    };
    const updated = editingId ? recipes.map(r => r.id===editingId ? recipe : r) : [...recipes, recipe];
    saveRecipes(updated); setView("section");
  }

  function handleDelete(id) {
    saveRecipes(recipes.filter(r => r.id !== id));
    setView("section");
  }

  function handlePhoto(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setForm({ ...form, photo: ev.target.result });
    reader.readAsDataURL(file);
  }

  const au = (arr,i,v) => { const c=[...arr]; c[i]=v; return c; };
  const aa = arr => [...arr,""];
  const ar = (arr,i) => arr.filter((_,idx)=>idx!==i);

  const filtered = activeCat ? recipes.filter(r => r.category === activeCat.id) : [];

  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Abril+Fatface&family=DM+Sans:wght@300;400;500&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; overflow: hidden; }
    body { font-family: 'DM Sans', sans-serif; background: #0a0a0a; color: #fff; }
    .app { max-width: 430px; margin: 0 auto; height: 100vh; display: flex; flex-direction: column; position: relative; overflow: hidden; background: #0a0a0a; }

    /* ── HOME ── */
    .home { flex: 1; display: flex; flex-direction: column; overflow-y: auto; scroll-snap-type: y mandatory; }
    .home-header { padding: 52px 28px 24px; background: #0a0a0a; flex-shrink: 0; }
    .home-title { font-family: 'Abril Fatface', serif; font-size: 38px; color: #fff; line-height: 1; letter-spacing: -1px; }
    .home-sub { font-size: 12px; color: rgba(255,255,255,0.4); letter-spacing: 3px; text-transform: uppercase; margin-top: 6px; }

    .cat-panel {
      flex-shrink: 0;
      height: 72vh;
      position: relative;
      cursor: pointer;
      overflow: hidden;
      scroll-snap-align: start;
    }
    .cat-panel-img {
      position: absolute; inset: 0;
      width: 100%; height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    .cat-panel:hover .cat-panel-img { transform: scale(1.03); }
    .cat-panel-overlay {
      position: absolute; inset: 0;
      background: linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 60%, transparent 100%);
    }
    .cat-panel-content {
      position: absolute; bottom: 0; left: 0; right: 0;
      padding: 32px 28px;
    }
    .cat-panel-label {
      font-family: 'Abril Fatface', serif;
      font-size: 52px;
      color: #fff;
      line-height: 0.95;
      letter-spacing: -2px;
      text-shadow: 0 2px 20px rgba(0,0,0,0.5);
    }
    .cat-panel-count {
      font-size: 11px;
      color: rgba(255,255,255,0.6);
      letter-spacing: 3px;
      text-transform: uppercase;
      margin-top: 8px;
    }
    .cat-panel-arrow {
      position: absolute; right: 28px; bottom: 36px;
      font-size: 22px; color: rgba(255,255,255,0.7);
    }

    /* ── SECTION ── */
    .section-view { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
    .section-hero {
      height: 260px; position: relative; flex-shrink: 0; overflow: hidden;
    }
    .section-hero-img { width: 100%; height: 100%; object-fit: cover; }
    .section-hero-overlay {
      position: absolute; inset: 0;
      background: linear-gradient(to bottom, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.7) 100%);
    }
    .section-hero-back {
      position: absolute; top: 52px; left: 20px;
      background: rgba(0,0,0,0.4); border: none; color: #fff;
      width: 36px; height: 36px; border-radius: 50%; font-size: 18px;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      backdrop-filter: blur(8px);
    }
    .section-hero-title {
      position: absolute; bottom: 24px; left: 24px; right: 24px;
      font-family: 'Abril Fatface', serif; font-size: 48px; color: #fff;
      line-height: 0.95; letter-spacing: -2px;
      text-shadow: 0 2px 30px rgba(0,0,0,0.6);
    }
    .section-cards { flex: 1; overflow-y: auto; padding: 20px 16px 100px; background: #0a0a0a; }
    .recipe-card {
      width: 100%; border-radius: 16px; overflow: hidden;
      margin-bottom: 16px; cursor: pointer;
      background: #1a1a1a; border: 1px solid rgba(255,255,255,0.08);
      transition: transform 0.2s;
    }
    .recipe-card:active { transform: scale(0.98); }
    .recipe-card-img { width: 100%; height: 200px; object-fit: cover; }
    .recipe-card-ph {
      width: 100%; height: 160px;
      display: flex; align-items: center; justify-content: center;
      font-size: 48px; position: relative; overflow: hidden;
    }
    .recipe-card-ph-bg {
      position: absolute; inset: 0;
      object-fit: cover; width: 100%; height: 100%;
      filter: brightness(0.35);
    }
    .recipe-card-ph-emoji { position: relative; z-index: 1; }
    .recipe-card-body { padding: 16px 18px 20px; }
    .recipe-card-title { font-family: 'Abril Fatface', serif; font-size: 22px; color: #fff; line-height: 1.1; }
    .recipe-card-sub { font-size: 12px; color: rgba(255,255,255,0.5); margin-top: 6px; line-height: 1.5; font-style: italic; }

    .empty-state { text-align: center; padding: 60px 20px; color: rgba(255,255,255,0.3); }
    .empty-state-icon { font-size: 56px; margin-bottom: 16px; opacity: 0.5; }
    .empty-state-text { font-size: 14px; letter-spacing: 1px; line-height: 1.6; }

    /* ── DETAIL ── */
    .detail-view { flex: 1; overflow-y: auto; background: #0a0a0a; }
    .detail-hero { height: 320px; position: relative; overflow: hidden; flex-shrink: 0; }
    .detail-hero-img { width: 100%; height: 100%; object-fit: cover; }
    .detail-hero-overlay {
      position: absolute; inset: 0;
      background: linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(10,10,10,1) 100%);
    }
    .detail-back {
      position: absolute; top: 52px; left: 20px;
      background: rgba(0,0,0,0.5); border: none; color: #fff;
      width: 36px; height: 36px; border-radius: 50%; font-size: 18px;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      backdrop-filter: blur(8px);
    }
    .detail-content { padding: 0 24px 120px; margin-top: -60px; position: relative; z-index: 2; }
    .detail-title { font-family: 'Abril Fatface', serif; font-size: 34px; color: #fff; line-height: 1; letter-spacing: -1px; margin-bottom: 8px; }
    .detail-sub { font-size: 13px; color: rgba(255,255,255,0.5); line-height: 1.5; font-style: italic; margin-bottom: 24px; }

    .d-section { margin-bottom: 28px; }
    .d-label { font-size: 10px; letter-spacing: 3px; text-transform: uppercase; color: rgba(255,255,255,0.35); margin-bottom: 14px; }

    .qty-row { display: flex; align-items: center; background: #1a1a1a; border-radius: 12px; padding: 4px; gap: 4px; margin-bottom: 24px; }
    .qty-unit { flex: 1; font-size: 12px; color: rgba(255,255,255,0.5); text-transform: uppercase; letter-spacing: 1px; padding: 0 12px; }
    .qty-ctrl { display: flex; align-items: center; gap: 0; }
    .qty-btn { background: #2a2a2a; border: none; color: #fff; width: 36px; height: 36px; border-radius: 8px; font-size: 18px; cursor: pointer; display: flex; align-items: center; justify-content: center; }
    .qty-num { font-family: 'Abril Fatface', serif; font-size: 22px; color: #fff; min-width: 40px; text-align: center; }

    .ing-list { list-style: none; }
    .ing-item { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.06); font-size: 14px; color: rgba(255,255,255,0.85); line-height: 1.4; }
    .ing-dot { width: 5px; height: 5px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; background: #fff; opacity: 0.4; }

    .step-item { display: flex; gap: 16px; margin-bottom: 18px; }
    .step-num { font-family: 'Abril Fatface', serif; font-size: 32px; color: rgba(255,255,255,0.1); flex-shrink: 0; width: 36px; line-height: 1; }
    .step-text { font-size: 14px; color: rgba(255,255,255,0.8); line-height: 1.65; padding-top: 4px; }

    .conseil-box { background: #1a1a1a; border-left: 3px solid rgba(255,255,255,0.25); border-radius: 0 12px 12px 0; padding: 14px 16px; }
    .conseil-text { font-size: 13px; color: rgba(255,255,255,0.65); line-height: 1.6; font-style: italic; }

    .notes-box { background: #1a1a1a; border-radius: 12px; padding: 18px; }
    .note-block { margin-bottom: 14px; }
    .note-lbl { font-size: 9px; letter-spacing: 3px; text-transform: uppercase; color: rgba(255,255,255,0.3); margin-bottom: 8px; }
    .note-pi { font-size: 13px; color: rgba(255,255,255,0.7); padding: 2px 0; }
    .note-t { font-size: 13px; color: rgba(255,255,255,0.7); line-height: 1.5; }

    .detail-actions { display: flex; gap: 10px; margin-top: 24px; }
    .btn-edit { flex: 1; background: #fff; color: #0a0a0a; border: none; padding: 14px; font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500; letter-spacing: 1px; text-transform: uppercase; cursor: pointer; border-radius: 12px; }
    .btn-del { background: transparent; color: rgba(255,80,80,0.8); border: 1px solid rgba(255,80,80,0.3); padding: 14px 18px; font-family: 'DM Sans', sans-serif; font-size: 13px; cursor: pointer; border-radius: 12px; }

    /* ── BOTTOM MENU ── */
    .bottom-bar {
      position: fixed; bottom: 0; left: 50%; transform: translateX(-50%);
      width: 100%; max-width: 430px;
      background: rgba(10,10,10,0.95); backdrop-filter: blur(20px);
      border-top: 1px solid rgba(255,255,255,0.08);
      padding: 16px 24px 28px;
      display: flex; justify-content: flex-end;
      z-index: 100;
    }
    .dots-btn { background: none; border: none; cursor: pointer; display: flex; flex-direction: column; gap: 4px; padding: 4px; }
    .dot-el { width: 4px; height: 4px; border-radius: 50%; background: rgba(255,255,255,0.6); }

    /* ── MENU OVERLAY ── */
    .menu-overlay {
      position: fixed; inset: 0; z-index: 200;
      background: rgba(0,0,0,0.6); backdrop-filter: blur(4px);
      display: flex; align-items: flex-end; justify-content: center;
    }
    .menu-sheet {
      width: 100%; max-width: 430px;
      background: #1a1a1a; border-radius: 24px 24px 0 0;
      padding: 12px 24px 48px;
    }
    .menu-handle { width: 36px; height: 4px; background: rgba(255,255,255,0.2); border-radius: 2px; margin: 0 auto 24px; }
    .menu-title { font-family: 'Abril Fatface', serif; font-size: 22px; color: #fff; margin-bottom: 20px; }
    .menu-item { display: flex; align-items: center; gap: 16px; padding: 16px 0; border-bottom: 1px solid rgba(255,255,255,0.06); cursor: pointer; }
    .menu-item-icon { font-size: 22px; width: 32px; text-align: center; }
    .menu-item-label { font-size: 15px; color: rgba(255,255,255,0.85); }
    .menu-cancel { width: 100%; background: rgba(255,255,255,0.08); border: none; color: rgba(255,255,255,0.6); padding: 14px; border-radius: 12px; font-family: 'DM Sans', sans-serif; font-size: 14px; cursor: pointer; margin-top: 16px; }

    /* ── FORM ── */
    .form-view { flex: 1; overflow-y: auto; background: #0a0a0a; padding: 60px 20px 120px; }
    .form-header { display: flex; align-items: center; gap: 16px; margin-bottom: 28px; }
    .form-back { background: none; border: none; color: rgba(255,255,255,0.5); font-size: 22px; cursor: pointer; }
    .form-title { font-family: 'Abril Fatface', serif; font-size: 26px; color: #fff; }
    .fl { font-size: 10px; letter-spacing: 3px; text-transform: uppercase; color: rgba(255,255,255,0.35); margin-bottom: 8px; display: block; margin-top: 4px; }
    .fi { width: 100%; background: #1a1a1a; border: 1px solid rgba(255,255,255,0.1); color: #fff; padding: 12px 14px; font-family: 'DM Sans', sans-serif; font-size: 14px; border-radius: 10px; outline: none; margin-bottom: 16px; }
    .ft { width: 100%; background: #1a1a1a; border: 1px solid rgba(255,255,255,0.1); color: #fff; padding: 12px 14px; font-family: 'DM Sans', sans-serif; font-size: 14px; border-radius: 10px; outline: none; margin-bottom: 16px; min-height: 80px; resize: vertical; }
    .fi:focus, .ft:focus { border-color: rgba(255,255,255,0.3); }
    .fi::placeholder, .ft::placeholder { color: rgba(255,255,255,0.2); }
    .qty-form-row { display: flex; gap: 10px; margin-bottom: 16px; }
    .qty-form-row .fi { margin-bottom: 0; }
    .arr-row { display: flex; gap: 8px; margin-bottom: 8px; align-items: flex-start; }
    .ai { flex: 1; background: #1a1a1a; border: 1px solid rgba(255,255,255,0.08); color: #fff; padding: 10px 12px; font-family: 'DM Sans', sans-serif; font-size: 13px; border-radius: 8px; outline: none; }
    .ai::placeholder { color: rgba(255,255,255,0.2); }
    .ar { background: none; border: none; color: rgba(255,80,80,0.6); font-size: 20px; cursor: pointer; padding: 4px; }
    .aa { background: rgba(255,255,255,0.05); border: 1px dashed rgba(255,255,255,0.15); color: rgba(255,255,255,0.4); padding: 10px; font-family: 'DM Sans', sans-serif; font-size: 12px; letter-spacing: 1px; cursor: pointer; border-radius: 8px; margin-bottom: 20px; width: 100%; }
    .ph-btn { width: 100%; background: #1a1a1a; border: 1px dashed rgba(255,255,255,0.15); color: rgba(255,255,255,0.4); padding: 20px; text-align: center; cursor: pointer; font-family: 'DM Sans', sans-serif; font-size: 13px; margin-bottom: 16px; border-radius: 10px; display: block; }
    .ph-prev { width: 100%; height: 160px; object-fit: cover; border-radius: 10px; margin-bottom: 16px; }
    .fsep { border: none; border-top: 1px solid rgba(255,255,255,0.06); margin: 20px 0; }
    .hint { font-size: 11px; color: rgba(255,255,255,0.25); margin-bottom: 12px; font-style: italic; }
    .btn-save { width: 100%; background: #fff; color: #0a0a0a; border: none; padding: 16px; font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500; letter-spacing: 2px; text-transform: uppercase; cursor: pointer; border-radius: 12px; margin-top: 8px; }
    .btn-cancel { width: 100%; background: transparent; color: rgba(255,255,255,0.3); border: 1px solid rgba(255,255,255,0.1); padding: 14px; font-family: 'DM Sans', sans-serif; font-size: 13px; cursor: pointer; border-radius: 12px; margin-top: 8px; }

    .save-toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: rgba(255,255,255,0.15); backdrop-filter: blur(10px); color: #fff; padding: 10px 20px; border-radius: 20px; font-size: 13px; z-index: 300; letter-spacing: 1px; }
    .loading { display: flex; align-items: center; justify-content: center; height: 100vh; font-family: 'Abril Fatface', serif; font-size: 22px; color: rgba(255,255,255,0.3); }
  `;

  const catEmoji = { entrees: "🥗", plats: "🍲", desserts: "🍮", epices: "🌶️" };

  if (loading) return <><style>{CSS}</style><div className="app"><div className="loading">Chargement…</div></div></>;

  return (
    <>
      <style>{CSS}</style>
      {saveStatus && <div className="save-toast">{saveStatus}</div>}

      <div className="app">

        {/* ── HOME ── */}
        {view === "home" && (
          <div className="home">
            <div className="home-header">
              <div className="home-title">Nino aux<br/>Fourneaux</div>
              <div className="home-sub">Carnet de cuisine</div>
            </div>
            {CATEGORIES.map(cat => {
              const count = recipes.filter(r => r.category === cat.id).length;
              return (
                <div key={cat.id} className="cat-panel" onClick={() => openSection(cat)}>
                  <img src={IMAGES[cat.id]} className="cat-panel-img" alt={cat.label} />
                  <div className="cat-panel-overlay" />
                  <div className="cat-panel-content">
                    <div className="cat-panel-label">{cat.label}</div>
                    <div className="cat-panel-count">{count} recette{count !== 1 ? "s" : ""}</div>
                  </div>
                  <div className="cat-panel-arrow">→</div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── SECTION ── */}
        {view === "section" && activeCat && (
          <div className="section-view">
            <div className="section-hero">
              <img src={IMAGES[activeCat.id]} className="section-hero-img" alt={activeCat.label} />
              <div className="section-hero-overlay" />
              <button className="section-hero-back" onClick={() => setView("home")}>←</button>
              <div className="section-hero-title">{activeCat.label}</div>
            </div>
            <div className="section-cards">
              {filtered.length === 0
                ? <div className="empty-state">
                    <div className="empty-state-icon">{catEmoji[activeCat.id]}</div>
                    <div className="empty-state-text">Aucune recette pour l'instant.<br/>Appuie sur ··· pour en ajouter une !</div>
                  </div>
                : filtered.map(r => (
                  <div key={r.id} className="recipe-card" onClick={() => openDetail(r)}>
                    {r.photo
                      ? <img src={r.photo} className="recipe-card-img" alt={r.title} />
                      : <div className="recipe-card-ph">
                          <img src={IMAGES[activeCat.id]} className="recipe-card-ph-bg" alt="" />
                          <span className="recipe-card-ph-emoji">{catEmoji[activeCat.id]}</span>
                        </div>
                    }
                    <div className="recipe-card-body">
                      <div className="recipe-card-title">{r.title}</div>
                      {r.subtitle && <div className="recipe-card-sub">{r.subtitle}</div>}
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        )}

        {/* ── DETAIL ── */}
        {view === "detail" && selected && (() => {
          const r = recipes.find(x => x.id === selected.id) || selected;
          const cat = CATEGORIES.find(x => x.id === r.category);
          const base = r.baseQuantity || 4;
          const isEpices = r.category === "epices";
          return (
            <div className="detail-view">
              <div className="detail-hero">
                <img src={r.photo || IMAGES[r.category]} className="detail-hero-img" alt={r.title} />
                <div className="detail-hero-overlay" />
                <button className="detail-back" onClick={() => setView("section")}>←</button>
              </div>
              <div className="detail-content">
                <div className="detail-title">{r.title}</div>
                {r.subtitle && <div className="detail-sub">{r.subtitle}</div>}

                <div className="d-section">
                  <div className="d-label">Quantité</div>
                  <div className="qty-row">
                    <div className="qty-unit">{r.quantityUnit || "personnes"}</div>
                    <div className="qty-ctrl">
                      <button className="qty-btn" onClick={() => setQty(q => Math.max(1, q-1))}>−</button>
                      <div className="qty-num">{qty}</div>
                      <button className="qty-btn" onClick={() => setQty(q => q+1)}>+</button>
                    </div>
                  </div>
                </div>

                {r.ingredients?.length > 0 && (
                  <div className="d-section">
                    <div className="d-label">Ingrédients</div>
                    <ul className="ing-list">
                      {r.ingredients.map((ing, i) => (
                        <li key={i} className="ing-item">
                          <span className="ing-dot" />
                          {scaleIngredient(ing, base, qty)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {r.steps?.length > 0 && (
                  <div className="d-section">
                    <div className="d-label">Étapes</div>
                    {r.steps.map((s, i) => (
                      <div key={i} className="step-item">
                        <div className="step-num">{i+1}</div>
                        <div className="step-text">{s}</div>
                      </div>
                    ))}
                  </div>
                )}

                {r.conseil && (
                  <div className="d-section">
                    <div className="d-label">💡 Conseil</div>
                    <div className="conseil-box"><div className="conseil-text">{r.conseil}</div></div>
                  </div>
                )}

                {isEpices && (r.notes?.profil?.length > 0 || r.notes?.piquant || r.notes?.utilisation) && (
                  <div className="d-section">
                    <div className="d-label">Notes</div>
                    <div className="notes-box">
                      {r.notes?.profil?.length > 0 && (
                        <div className="note-block">
                          <div className="note-lbl">Profil aromatique</div>
                          {r.notes.profil.map((p,i) => <div key={i} className="note-pi">• {p}</div>)}
                        </div>
                      )}
                      {r.notes?.piquant && (
                        <div className="note-block">
                          <div className="note-lbl">Niveau de piquant</div>
                          <div className="note-t">{r.notes.piquant}</div>
                        </div>
                      )}
                      {r.notes?.utilisation && (
                        <div className="note-block">
                          <div className="note-lbl">Sur quoi l'utiliser</div>
                          <div className="note-t">{r.notes.utilisation}</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="detail-actions">
                  <button className="btn-edit" onClick={() => openEdit(r)}>Modifier</button>
                  <button className="btn-del" onClick={() => { if(confirm("Supprimer ?")) handleDelete(r.id); }}>Supprimer</button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ── FORM ── */}
        {view === "form" && (
          <div className="form-view">
            <div className="form-header">
              <button className="form-back" onClick={() => setView("section")}>←</button>
              <div className="form-title">{editingId ? "Modifier" : "Nouvelle recette"}</div>
            </div>

            <label className="fl">Titre *</label>
            <input className="fi" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Nom de la recette" />

            <label className="fl">Sous-titre</label>
            <textarea className="ft" value={form.subtitle} onChange={e => setForm({...form, subtitle: e.target.value})} placeholder="Une courte description…" />

            <label className="fl">Photo</label>
            {form.photo && <img src={form.photo} alt="preview" className="ph-prev" />}
            <label className="ph-btn">
              📷 {form.photo ? "Changer la photo" : "Ajouter une photo"}
              <input type="file" accept="image/*" style={{display:"none"}} onChange={handlePhoto} />
            </label>

            <label className="fl">Quantité de base</label>
            <div className="qty-form-row">
              <input className="fi" type="number" min="1" value={form.baseQuantity} onChange={e => setForm({...form, baseQuantity: e.target.value})} style={{width:80, flex:"none"}} />
              <input className="fi" value={form.quantityUnit} onChange={e => setForm({...form, quantityUnit: e.target.value})} placeholder="personnes" />
            </div>

            <hr className="fsep" />

            <label className="fl">Ingrédients</label>
            <p className="hint">Commence par le nombre pour le calcul automatique. Ex : "3 tomates"</p>
            {form.ingredients.map((ing, i) => (
              <div key={i} className="arr-row">
                <input className="ai" value={ing} onChange={e => setForm({...form, ingredients: au(form.ingredients, i, e.target.value)})} placeholder={`Ingrédient ${i+1}`} />
                {form.ingredients.length > 1 && <button className="ar" onClick={() => setForm({...form, ingredients: ar(form.ingredients, i)})}>×</button>}
              </div>
            ))}
            <button className="aa" onClick={() => setForm({...form, ingredients: aa(form.ingredients)})}>+ Ajouter un ingrédient</button>

            <label className="fl">Étapes</label>
            {form.steps.map((s, i) => (
              <div key={i} className="arr-row">
                <textarea className="ai" value={s} onChange={e => setForm({...form, steps: au(form.steps, i, e.target.value)})} placeholder={`Étape ${i+1}…`} style={{minHeight:60, resize:"vertical"}} />
                {form.steps.length > 1 && <button className="ar" onClick={() => setForm({...form, steps: ar(form.steps, i)})}>×</button>}
              </div>
            ))}
            <button className="aa" onClick={() => setForm({...form, steps: aa(form.steps)})}>+ Ajouter une étape</button>

            <hr className="fsep" />
            <label className="fl">💡 Conseil</label>
            <textarea className="ft" value={form.conseil} onChange={e => setForm({...form, conseil: e.target.value})} placeholder="Astuce, conseil de préparation…" />

            {activeCat?.id === "epices" && (
              <>
                <hr className="fsep" />
                <label className="fl">Profil aromatique</label>
                {(form.notes.profil || [""]).map((p, i) => (
                  <div key={i} className="arr-row">
                    <input className="ai" value={p} onChange={e => setForm({...form, notes: {...form.notes, profil: au(form.notes.profil||[""], i, e.target.value)}})} placeholder="Ex: Urfa → fumé…" />
                    {(form.notes.profil||[""]).length > 1 && <button className="ar" onClick={() => setForm({...form, notes: {...form.notes, profil: ar(form.notes.profil, i)}})}>×</button>}
                  </div>
                ))}
                <button className="aa" onClick={() => setForm({...form, notes: {...form.notes, profil: aa(form.notes.profil||[""])}})}>+ Ajouter</button>

                <label className="fl">Niveau de piquant</label>
                <input className="fi" value={form.notes.piquant} onChange={e => setForm({...form, notes: {...form.notes, piquant: e.target.value}})} placeholder="Ex: Fort mais complexe…" />

                <label className="fl">Sur quoi l'utiliser</label>
                <input className="fi" value={form.notes.utilisation} onChange={e => setForm({...form, notes: {...form.notes, utilisation: e.target.value}})} placeholder="Ex: Agneau, viandes rouges…" />
              </>
            )}

            <button className="btn-save" onClick={handleSave}>Sauvegarder</button>
            <button className="btn-cancel" onClick={() => setView("section")}>Annuler</button>
          </div>
        )}

        {/* ── BOTTOM BAR ── */}
        {(view === "section" || view === "detail") && (
          <div className="bottom-bar">
            <button className="dots-btn" onClick={() => setMenuOpen(true)}>
              <div className="dot-el" /><div className="dot-el" /><div className="dot-el" />
            </button>
          </div>
        )}

        {/* ── MENU SHEET ── */}
        {menuOpen && (
          <div className="menu-overlay" onClick={() => setMenuOpen(false)}>
            <div className="menu-sheet" onClick={e => e.stopPropagation()}>
              <div className="menu-handle" />
              <div className="menu-title">Options</div>
              <div className="menu-item" onClick={openNew}>
                <div className="menu-item-icon">✏️</div>
                <div className="menu-item-label">Ajouter une recette</div>
              </div>
              {view === "detail" && selected && (
                <div className="menu-item" onClick={() => { const r = recipes.find(x=>x.id===selected.id)||selected; openEdit(r); }}>
                  <div className="menu-item-icon">🔧</div>
                  <div className="menu-item-label">Modifier cette recette</div>
                </div>
              )}
              <div className="menu-item" onClick={() => { setMenuOpen(false); setView("home"); }}>
                <div className="menu-item-icon">🏠</div>
                <div className="menu-item-label">Retour à l'accueil</div>
              </div>
              <button className="menu-cancel" onClick={() => setMenuOpen(false)}>Fermer</button>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
