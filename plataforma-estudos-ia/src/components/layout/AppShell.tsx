import React, { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  Stethoscope,
  Sparkles,
  Layers,
  ClipboardCheck,
  Terminal,
  BookmarkCheck,
  LogOut,
  Menu,
  X,
} from "lucide-react";

interface AppShellProps {
  userEmail: string;
  onSignOut: () => void;
}

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/disciplinas", label: "Disciplinas e Conteúdos", icon: BookOpen },
  { to: "/diagnostico", label: "Avaliação Diagnóstica", icon: Stethoscope },
  { to: "/atividades", label: "Gerador de Atividades", icon: Sparkles },
  { to: "/revisao-integrada", label: "Revisão Integrada", icon: Layers },
  { to: "/simulados", label: "Modo Prova e Simulados", icon: ClipboardCheck },
  { to: "/laboratorio", label: "Laboratório C17 & Portugol", icon: Terminal },
  { to: "/anotacoes", label: "Anotações e Favoritos", icon: BookmarkCheck },
];

export const AppShell: React.FC<AppShellProps> = ({ userEmail, onSignOut }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
          <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
            IA
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">EstudoAtivo</p>
            <p className="text-[11px] text-slate-500">C17 • Portugol • Multi-matéria</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">{renderLinks()}</div>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="px-2">
            <p className="text-xs font-medium text-slate-900 truncate">
              {userEmail}
            </p>
            <p className="text-[11px] text-emerald-700">
              Acesso livre a todos os tópicos
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>

      {/* Cabeçalho Mobile */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-md bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
            IA
          </div>
          <span className="font-semibold text-sm text-slate-900">
            EstudoAtivo
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Abrir menu"
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="w-72 max-w-[85vw] h-full bg-white p-4 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
                <span className="font-semibold text-sm text-slate-900">Navegação</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderLinks(() => setMobileMenuOpen(false))}
            </div>

            <div className="pt-4 border-t border-slate-200">
              <p className="text-xs text-slate-500 truncate mb-2">{userEmail}</p>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-rose-700 bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Área Principal */}
      <main className="flex-1 lg:pl-68">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};