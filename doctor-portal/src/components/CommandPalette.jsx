import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, Moon, Search } from "lucide-react";

/**
 * ⌘K / Ctrl+K palette. `commands` are static navigation entries: { id, label, hint, icon, to | run }.
 */
const CommandPalette = ({ open, onClose, commands, onToggleTheme }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setIndex(0);
    setTimeout(() => input.current?.focus(), 0);
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = [
      ...commands,
      { id: "theme", label: "Toggle dark mode", icon: Moon, group: "Actions", run: onToggleTheme },
    ].filter((c) => !q || c.label.toLowerCase().includes(q));
    return base;
  }, [query, commands, onToggleTheme]);

  useEffect(() => setIndex(0), [query]);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [index]);

  if (!open) return null;

  const run = (item) => {
    onClose();
    if (item.run) item.run();
    else if (item.to) navigate(item.to);
  };

  const onKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && results[index]) {
      e.preventDefault();
      run(results[index]);
    } else if (e.key === "Escape") onClose();
  };

  let lastGroup = null;

  return (
    <div className="dialog-backdrop palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <label className="palette-search">
          <Search size={18} />
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKey}
            placeholder="Jump to…"
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
          />
          <kbd>esc</kbd>
        </label>
        <ul className="palette-list" id="palette-list" role="listbox" ref={list}>
          {results.length === 0 && <li className="palette-empty">No results for “{query}”</li>}
          {results.map((item, i) => {
            const Icon = item.icon;
            const group = item.group || "Go to";
            const header = group !== lastGroup;
            lastGroup = group;
            return (
              <li key={item.id} role="presentation">
                {header && <span className="palette-group">{group}</span>}
                <button
                  role="option"
                  aria-selected={i === index}
                  className="palette-item"
                  onMouseMove={() => setIndex(i)}
                  onClick={() => run(item)}
                >
                  {Icon && <Icon size={17} />}
                  <span className="palette-label">{item.label}</span>
                  {item.hint && <span className="palette-hint">{item.hint}</span>}
                  {i === index && <CornerDownLeft size={14} className="palette-enter" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

/** Opens on ⌘K / Ctrl+K and on "/" when not typing. */
export const usePaletteShortcut = (setOpen) => {
  useEffect(() => {
    const onKey = (e) => {
      const typing = /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
};

export default CommandPalette;
