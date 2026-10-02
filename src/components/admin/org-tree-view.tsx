"use client";

import { useState } from "react";
import type { OrgUnitTreeNode } from "@/modules/admin/application/admin-service";
import {
  ChevronDown,
  ChevronRight,
  Building2,
  FolderTree,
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
  searchQuery
}: {
  node: OrgUnitTreeNode;
  expandedIds: Set<string>;
  toggleExpand: (id: string) => void;
  searchQuery: string;
}) {
  const hasChildren = node.children && node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isPilot = node.provenance === "PILOT_DEMO";

  const matchesSearch =
    !searchQuery ||
    node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    node.code.toLowerCase().includes(searchQuery.toLowerCase());

  return (
    <div className="flex flex-col">
      <div
        className={cn(
          "flex items-center justify-between border-b border-[#F0F4F8] py-2.5 px-3 transition-colors hover:bg-[#F8FAFC]",
          matchesSearch && searchQuery ? "bg-amber-50/50" : ""
        )}
        style={{ paddingLeft: `${node.level * 24 + 12}px` }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleExpand(node.id)}
              className="grid h-6 w-6 place-items-center rounded hover:bg-[#E6EBF2] text-[#667085] transition-colors"
              aria-label={isExpanded ? "Collapse" : "Expand"}
            >
              {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </button>
          ) : (
            <span className="h-6 w-6" />
          )}

          <Building2
            size={16}
            className={isPilot ? "text-amber-600 shrink-0" : "text-[#1756A9] shrink-0"}
          />

          <span className="font-semibold text-xs text-[#102D5C] truncate sm:text-sm">
            {node.name}
          </span>
          <span className="rounded bg-[#F0F4F8] px-1.5 py-0.5 font-mono text-[10px] text-[#475467]">
            {node.code}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="rounded-full bg-[#EBF3FC] px-2 py-0.5 text-[10px] font-medium text-[#1756A9]">
            {node.type}
          </span>

          {isPilot ? (
            <span
              data-testid={`badge-pilot-${node.code}`}
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200"
            >
              <FlaskConical size={10} />
              PILOT_DEMO
            </span>
          ) : (
            <span
              data-testid={`badge-official-${node.code}`}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200"
            >
              <CheckCircle2 size={10} />
              OFFICIAL_SKELETON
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
      {/* Disclaimer / Notice Banner */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck size={20} className="text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed sm:text-sm">
            <p className="font-semibold text-amber-950">
              Quy tắc phân định nguồn gốc cơ cấu tổ chức (Provenance Isolation)
            </p>
            <p className="mt-0.5">
              Cây tổ chức thể hiện rõ ràng hai phân loại:{" "}
              <strong className="text-emerald-800">OFFICIAL_SKELETON</strong> là các đơn vị thuộc
              khung cơ cấu chính thức của VietABank (Hội đồng Quản trị, Ban Điều hành, Khối, Chi
              nhánh...). <strong className="text-amber-800">PILOT_DEMO</strong> là các
              phòng/ban/nhóm phục vụ thử nghiệm mô hình phân quyền Khối Khách hàng Doanh nghiệp
              (KHDN) và <em>không được suy diễn</em> là sơ đồ tổ chức thực tế chính thức ngoài phạm
              vi thử nghiệm.
            </p>
          </div>
        </div>
      </div>

      {/* Control Bar: Search and Expand/Collapse */}
      <div className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
          <input
            type="text"
            placeholder="Tìm theo tên hoặc mã đơn vị..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[#D0D7E2] bg-white py-1.5 pl-9 pr-3 text-xs text-[#102D5C] placeholder:text-[#667085] focus:border-[#1756A9] focus:outline-none sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={expandAll} className="btn-secondary text-xs h-8 px-3">
            <FolderTree size={14} />
            Mở rộng tất cả
          </button>
          <button type="button" onClick={collapseAll} className="btn-secondary text-xs h-8 px-3">
            Thu gọn tất cả
          </button>
        </div>
      </div>

      {/* Tree Container */}
      <div className="surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E6EBF2] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#475467]">
          <span>Đơn vị tổ chức</span>
          <span>Phân loại & Nguồn gốc</span>
        </div>

        <div className="divide-y divide-[#F0F4F8]">
          {initialTree.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#667085]">
              Không có dữ liệu đơn vị tổ chức.
            </div>
          ) : (
            initialTree.map((rootNode) => (
              <TreeNodeRow
                key={rootNode.id}
                node={rootNode}
                expandedIds={expandedIds}
                toggleExpand={toggleExpand}
                searchQuery={search}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
