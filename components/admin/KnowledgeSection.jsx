"use client";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const EMPTY_FORM = { topic: "", keywords: "", content: "", isActive: true };

const KnowledgeSection = ({ adminUid }) => {
  const [entries, setEntries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [previewQuery, setPreviewQuery] = useState("");
  const [previewResult, setPreviewResult] = useState(null);
  const [previewing, setPreviewing] = useState(false);

  const load = async () => {
    try {
      const res = await fetch(`/api/admin/knowledge?admin_uid=${adminUid}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setEntries(data.entries || []);
    } catch {
      toast.error("Error al cargar la base de conocimientos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminUid]);

  const filtered = useMemo(() => {
    const list = entries || [];
    const q = filter.trim().toLowerCase();
    if (!q) return list;
    return list.filter((entry) =>
      [entry.topic, entry.content, ...(entry.keywords || [])]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [entries, filter]);

  const stats = useMemo(() => {
    const list = entries || [];
    const active = list.filter((entry) => entry.is_active).length;
    return { total: list.length, active, inactive: list.length - active };
  }, [entries]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (entry) => {
    setEditingId(entry.id);
    setForm({
      topic: entry.topic || "",
      keywords: (entry.keywords || []).join(", "),
      content: entry.content || "",
      isActive: entry.is_active !== false,
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const payloadFromForm = () => ({
    topic: form.topic.trim(),
    keywords: form.keywords
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    content: form.content.trim(),
    isActive: form.isActive,
  });

  const handleSave = async (event) => {
    event.preventDefault();
    const payload = payloadFromForm();
    if (!payload.topic || !payload.content) {
      toast.error("Completá el tema y el contenido.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/knowledge", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_uid: adminUid, id: editingId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al guardar");

      if (editingId) {
        setEntries((prev) =>
          prev.map((entry) => (entry.id === editingId ? data.entry : entry))
        );
        toast.success("Entrada actualizada.");
      } else {
        setEntries((prev) => [...(prev || []), data.entry]);
        toast.success("Entrada creada.");
      }
      closeForm();
      setPreviewResult(null);
    } catch (err) {
      toast.error(err.message || "Error al guardar la entrada.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (entry) => {
    setBusyId(entry.id);
    try {
      const res = await fetch("/api/admin/knowledge", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_uid: adminUid,
          id: entry.id,
          topic: entry.topic,
          keywords: entry.keywords || [],
          content: entry.content,
          isActive: !entry.is_active,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al actualizar");
      setEntries((prev) =>
        prev.map((item) => (item.id === entry.id ? data.entry : item))
      );
      toast.success(data.entry.is_active ? "Entrada activada." : "Entrada desactivada.");
    } catch (err) {
      toast.error(err.message || "Error al actualizar la entrada.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/knowledge?id=${id}&admin_uid=${adminUid}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al eliminar");
      setEntries((prev) => prev.filter((entry) => entry.id !== id));
      toast.success("Entrada eliminada.");
    } catch (err) {
      toast.error(err.message || "Error al eliminar la entrada.");
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  };

  const handlePreview = async () => {
    const query = previewQuery.trim();
    if (!query) return;
    setPreviewing(true);
    try {
      const res = await fetch("/api/admin/knowledge/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_uid: adminUid, query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al probar la consulta");
      setPreviewResult(data);
    } catch (err) {
      toast.error(err.message || "Error al probar la consulta.");
    } finally {
      setPreviewing(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Conocimiento</h2>
          <p className="text-sm text-gray-400 mt-1">
            Base de datos que usa Sofi para responder preguntas fuera del flujo
          </p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2 text-sm font-medium text-white bg-[#0051FF] rounded-lg hover:bg-[#0040cc] transition-colors"
        >
          Nueva entrada
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          <p className="text-xs text-gray-400">Entradas</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <p className="text-2xl font-bold text-emerald-600">{stats.active}</p>
          <p className="text-xs text-gray-400">Activas</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <p className="text-2xl font-bold text-gray-400">{stats.inactive}</p>
          <p className="text-xs text-gray-400">Inactivas</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-3">
        <p className="text-sm font-semibold text-gray-900">Probar consulta</p>
        <p className="text-xs text-gray-400">
          Escribí una pregunta como la haría un cliente para ver qué entradas respondería el bot.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={previewQuery}
            onChange={(e) => setPreviewQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handlePreview()}
            placeholder="¿Cuánto cuesta el motor de ventas?"
            className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0051FF]/30"
          />
          <button
            onClick={handlePreview}
            disabled={previewing || !previewQuery.trim()}
            className="px-4 py-2 text-sm font-medium text-[#0051FF] bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50"
          >
            {previewing ? "Probando..." : "Probar"}
          </button>
        </div>
        {previewResult && (
          <div className="rounded-lg bg-gray-50 border border-gray-100 p-3 space-y-2">
            <p className="text-xs text-gray-400">
              {previewResult.source === "db"
                ? "Resultado usando la base editable"
                : "Resultado usando la base estática (todavía no hay entradas activas)"}
            </p>
            {previewResult.matches.length === 0 ? (
              <p className="text-sm text-gray-500">Ninguna entrada coincide.</p>
            ) : (
              <ul className="space-y-1">
                {previewResult.matches.map((match, index) => (
                  <li key={`${match.topic}-${index}`} className="text-sm text-gray-700">
                    <span className="font-medium">{match.topic}:</span>{" "}
                    {match.content.slice(0, 140)}
                    {match.content.length > 140 ? "…" : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-900">
              {editingId ? "Editar entrada" : "Nueva entrada"}
            </p>
            <button
              type="button"
              onClick={closeForm}
              className="text-sm text-gray-400 hover:text-gray-600"
            >
              Cancelar
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-gray-600 space-y-1">
              <span>Tema</span>
              <input
                value={form.topic}
                onChange={(e) => setForm((prev) => ({ ...prev, topic: e.target.value }))}
                placeholder="Costo de Motor de Ventas"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0051FF]/30"
              />
            </label>
            <label className="text-sm text-gray-600 space-y-1">
              <span>Palabras clave (separadas por coma)</span>
              <input
                value={form.keywords}
                onChange={(e) => setForm((prev) => ({ ...prev, keywords: e.target.value }))}
                placeholder="precio, cuánto cuesta, inversión"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0051FF]/30"
              />
            </label>
          </div>

          <label className="text-sm text-gray-600 space-y-1 block">
            <span>Contenido</span>
            <textarea
              value={form.content}
              onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
              rows={5}
              placeholder="Texto que el bot usará como fuente para responder."
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0051FF]/30"
            />
          </label>

          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
              className="rounded border-gray-300"
            />
            Activa (el bot puede usarla)
          </label>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-[#0051FF] rounded-lg hover:bg-[#0040cc] transition-colors disabled:opacity-50"
          >
            {saving ? "Guardando..." : editingId ? "Guardar cambios" : "Crear entrada"}
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-gray-100">
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Buscar entradas..."
            className="w-full sm:max-w-sm px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0051FF]/30"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin w-6 h-6 border-4 border-[#0051FF] border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-sm text-gray-400">
              {entries && entries.length === 0
                ? "Todavía no hay entradas. Creá la primera."
                : "No hay entradas que coincidan con la búsqueda."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tema</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Contenido</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50/50 transition-colors align-top">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900">{entry.topic}</p>
                      {entry.keywords?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {entry.keywords.slice(0, 4).map((keyword) => (
                            <span
                              key={keyword}
                              className="px-2 py-0.5 text-[11px] rounded-full bg-gray-100 text-gray-500"
                            >
                              {keyword}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 hidden lg:table-cell">
                      <span className="block max-w-[360px]">
                        {entry.content.slice(0, 160)}
                        {entry.content.length > 160 ? "…" : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggle(entry)}
                        disabled={busyId === entry.id}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-50 ${
                          entry.is_active
                            ? "text-emerald-600 bg-emerald-50 border-emerald-100"
                            : "text-gray-500 bg-gray-50 border-gray-200"
                        }`}
                      >
                        {entry.is_active ? "Activa" : "Inactiva"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {confirmDeleteId === entry.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-xs text-gray-500">¿Eliminar?</span>
                          <button
                            onClick={() => handleDelete(entry.id)}
                            disabled={busyId === entry.id}
                            className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                          >
                            Sí
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs font-medium text-gray-500 hover:underline"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() => openEdit(entry)}
                            className="text-xs font-medium text-[#0051FF] hover:underline"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(entry.id)}
                            className="text-xs font-medium text-red-500 hover:underline"
                          >
                            Eliminar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};

export default KnowledgeSection;
