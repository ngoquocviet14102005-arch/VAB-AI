"use client";

import { useState } from "react";
import type { OrgUnitTreeNode } from "@/modules/admin/application/admin-service";
import {
  ChevronDown,
  ChevronRight,
  Building2,
  Search,
  CheckCircle2,
  FlaskConical,
  ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

function TreeNodeRow({
  node,
  expandedIds,
  toggleExpand,
  searchQuery,
  selectedId,
  onSelect
}: {
  node: OrgUnitTreeNode;
  expandedIds: Set<string>;
  toggleExpand: (id: string) => void;
  searchQuery: string;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const hasChildren = node.children && node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedId === node.id;
  const isPilot = node.provenance === "PILOT_DEMO";

  const matchesSearch =
    !searchQuery ||
    node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    node.code.toLowerCase().includes(searchQuery.toLowerCase());

  return (
    <div className="flex flex-col">
      <div
        className={cn(
          "flex items-center justify-between border-b border-[var(--line)] py-2.5 px-3 transition-colors hover:bg-[var(--surface-soft)]",
          isSelected ? "bg-[var(--art-fill)] text-[var(--blue)] font-medium" : "",
          matchesSearch && searchQuery && !isSelected ? "bg-amber-50/50" : ""
        )}
        style={{ paddingLeft: `${node.level * 20 + 10}px` }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleExpand(node.id)}
              className="grid h-6 w-6 place-items-center rounded hover:bg-[var(--surface-soft)] text-[var(--muted)] transition-colors shrink-0"
              aria-label={isExpanded ? `Thu gọn ${node.name}` : `Mở rộng ${node.name}`}
              aria-expanded={isExpanded}
            >
              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          ) : (
            <span className="h-6 w-6 shrink-0" />
          )}

          <button
            type="button"
            data-admin-org={node.id}
            aria-current={isSelected}
            onClick={() => onSelect(node.id)}
            className="flex items-center gap-2 text-left truncate text-xs sm:text-sm font-medium hover:underline cursor-pointer"
          >
            <Building2
              size={15}
              className={isPilot ? "text-amber-600 shrink-0" : "text-[var(--blue)] shrink-0"}
            />
            <span className="truncate">{node.name}</span>
          </button>
          <span className="rounded bg-[var(--surface-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)] shrink-0">
            {node.code}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {isPilot ? (
            <span
              data-testid={`badge-pilot-${node.code}`}
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800"
            >
              <FlaskConical size={9} />
              Thí điểm
            </span>
          ) : (
            <span
              data-testid={`badge-official-${node.code}`}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800"
            >
              <CheckCircle2 size={9} />
              Tham chiếu
            </span>
          )}
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div className="flex flex-col">
          {node.children!.map((child) => (
            <TreeNodeRow
              key={child.id}
              node={child}
              expandedIds={expandedIds}
              toggleExpand={toggleExpand}
              searchQuery={searchQuery}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function OrgTreeView({ initialTree }: { initialTree: OrgUnitTreeNode[] }) {
  const [search, setSearch] = useState("");
  // By default expand top levels
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const ids = new Set<string>();
    function collect(nodes: OrgUnitTreeNode[]) {
      for (const n of nodes) {
        if (n.level <= 1) ids.add(n.id);
        if (n.children) collect(n.children);
      }
    }
    collect(initialTree);
    return ids;
  });

  const [selectedId, setSelectedId] = useState<string>(() => initialTree[0]?.id ?? "");

  function findNode(nodes: OrgUnitTreeNode[], id: string): OrgUnitTreeNode | null {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children) {
        const found = findNode(n.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  function countUnits(nodes: OrgUnitTreeNode[]): number {
    let count = 0;
    for (const n of nodes) {
      count++;
      if (n.children) count += countUnits(n.children);
    }
    return count;
  }

  const selectedNode = findNode(initialTree, selectedId) ?? initialTree[0] ?? null;
  const parentNode = selectedNode?.parentId ? findNode(initialTree, selectedNode.parentId) : null;
  const parentDisplayName = selectedNode?.parentId
    ? (parentNode?.name ?? "Chưa xác định")
    : "Không có (Cấp cao nhất)";
  const totalUnits = countUnits(initialTree);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    const ids = new Set<string>();
    function collect(nodes: OrgUnitTreeNode[]) {
      for (const n of nodes) {
        ids.add(n.id);
        if (n.children) collect(n.children);
      }
    }
    collect(initialTree);
    setExpandedIds(ids);
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  return (
    <div className="space-y-4">
      {/* Subhead matching prototype */}
      <div className="admin-subhead flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">Cơ cấu tổ chức</h2>
          <p className="text-sm text-[var(--muted)]">Chọn một đơn vị để xem thông tin và nhân sự được gán.</p>
        </div>
        <span className="admin-badge text-xs px-2.5 py-1 rounded bg-[var(--surface-soft)] text-[var(--muted)] font-medium">
          {totalUnits} đơn vị
        </span>
      </div>

      {/* Compact Provenance Info */}
      <div className="rounded-lg border border-amber-200/80 bg-amber-50/60 p-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-amber-700 dark:text-amber-300 shrink-0" />
          <span>Phân định nguồn gốc: <strong className="text-emerald-800 dark:text-emerald-300">Khung cơ cấu tham chiếu</strong> (OFFICIAL_SKELETON) và <strong className="text-amber-800 dark:text-amber-300">Cơ cấu thí điểm</strong> (PILOT_DEMO - Khối KHDN).</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            aria-label="Mở rộng tất cả đơn vị"
            className="btn-secondary text-[11px] h-7 px-2"
          >
            Mở rộng
          </button>
          <button
            type="button"
            onClick={collapseAll}
            aria-label="Thu gọn tất cả đơn vị"
            className="btn-secondary text-[11px] h-7 px-2"
          >
            Thu gọn
          </button>
        </div>
      </div>

      {/* Grid: 2 columns matching .admin-org-grid in prototype */}
      <div className="admin-org-grid grid grid-cols-1 md:grid-cols-[minmax(260px,1fr)_minmax(0,1.4fr)] gap-5 items-start">
        {/* Left Column: Tree */}
        <section className="admin-surface admin-tree border border-[var(--line)] rounded-xl bg-[var(--surface)] shadow-sm overflow-hidden" aria-label="Cây đơn vị">
          <div className="p-3 border-b border-[var(--line)] bg-[var(--surface-soft)]">
            <div className="relative">
              <label htmlFor="admin-org-search" className="sr-only">
                Tìm đơn vị
              </label>
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
              <input
                id="admin-org-search"
                type="text"
                aria-label="Tìm đơn vị"
                placeholder="Tìm đơn vị..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md border border-[var(--input-line)] bg-[var(--surface)] py-1 pl-8 pr-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--blue)] focus:outline-none"
              />
            </div>
          </div>
          <div className="divide-y divide-[var(--line)] max-h-[560px] overflow-y-auto">
            {initialTree.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--muted)]">Không có dữ liệu đơn vị.</div>
            ) : (
              initialTree.map((rootNode) => (
                <TreeNodeRow
                  key={rootNode.id}
                  node={rootNode}
                  expandedIds={expandedIds}
                  toggleExpand={toggleExpand}
                  searchQuery={search}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                />
              ))
            )}
          </div>
        </section>

        {/* Right Column: Selected Unit Detail matching prototype */}
        <section className="admin-surface admin-org-detail border border-[var(--line)] rounded-xl bg-[var(--surface)] p-6 shadow-sm" aria-label="Chi tiết đơn vị">
          {selectedNode ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-[var(--ink)]">{selectedNode.name}</h2>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--surface-soft)] text-[var(--muted)]">{selectedNode.code}</span>
                </div>
                <p className="text-xs text-[var(--muted)] mt-1">
                  Đơn vị thuộc cấp độ phân cấp {selectedNode.level} ({selectedNode.type}).
                </p>
              </div>

              <dl className="admin-facts space-y-2 border-t border-[var(--line)] pt-3 text-xs">
                <div className="flex justify-between py-1 border-b border-[var(--line)]/50">
                  <dt className="text-[var(--muted)]">Phân loại nguồn gốc</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {selectedNode.provenance === "OFFICIAL_SKELETON" ? (
                      <span className="text-emerald-700 dark:text-emerald-300">Khung cơ cấu tham chiếu (OFFICIAL_SKELETON)</span>
                    ) : (
                      <span className="text-amber-800 dark:text-amber-300">Cơ cấu thí điểm (PILOT_DEMO)</span>
                    )}
                  </dd>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--line)]/50">
                  <dt className="text-[var(--muted)]">Đơn vị cấp trên</dt>
                  <dd className="font-semibold text-[var(--ink)]">{parentDisplayName}</dd>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--line)]/50">
                  <dt className="text-[var(--muted)]">Đơn vị trực thuộc</dt>
                  <dd className="font-semibold text-[var(--ink)]">{selectedNode.children?.length ?? 0} đơn vị con</dd>
                </div>
              </dl>

              <div className="border-t border-[var(--line)] pt-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2">Nhân sự trong đơn vị</h3>
                <p className="admin-empty text-xs text-[var(--muted)] py-4 text-center bg-[var(--surface-soft)]/50 rounded-lg border border-dashed border-[var(--line)]">
                  Chưa có thông tin nhân sự cho đơn vị này.
                </p>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-[var(--muted)]">Chọn một đơn vị bên trái để xem chi tiết.</div>
          )}
        </section>
      </div>
    </div>
  );
}
