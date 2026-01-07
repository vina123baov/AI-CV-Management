"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

interface PaginationProps {
  totalItems: number;
  pageSize?: number;
  currentPage: number;
  onChange: (page: number) => void;
  item?: string; // tên đối tượng, ví dụ "ứng viên"
}

export default function Pagination({
  totalItems,
  pageSize = 10,
  currentPage,
  onChange,
  item = "CV",
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  const disabledPrev = currentPage <= 1;
  const disabledNext = currentPage >= totalPages;

  const btnBase =
    "p-2 rounded-md inline-flex items-center justify-center transition-all border";
  const btnEnabled =
    "hover:bg-primary/10 hover:text-primary focus:ring-2 focus:ring-primary/40 border-gray-300 bg-white text-gray-700";
  const btnDisabled =
    "cursor-not-allowed opacity-80 border-gray-300 bg-gray-100 text-gray-500";

  return (
    <div className="mt-6 grid grid-cols-3 items-center">
      {/* Thông tin CV đang hiển thị */}
      <div className="text-sm text-gray-600">
        Hiển thị{" "}
        <span className="font-medium text-gray-900">
          {start}-{end}
        </span>{" "}
        / <span className="font-medium text-gray-900">{totalItems}</span> {item}
      </div>

      {/* Nút phân trang */}
      <div className="flex justify-center items-center gap-2">
        {/* Trang đầu */}
        <button
          aria-label="Trang đầu"
          className={`${btnBase} ${disabledPrev ? btnDisabled : btnEnabled}`}
          onClick={() => onChange(1)}
          disabled={disabledPrev}
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>

        {/* Trang trước */}
        <button
          aria-label="Trang trước"
          className={`${btnBase} ${disabledPrev ? btnDisabled : btnEnabled}`}
          onClick={() => onChange(Math.max(1, currentPage - 1))}
          disabled={disabledPrev}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Hiển thị trang hiện tại */}
        <div className="px-4 py-1.5 rounded-md bg-accent/10 text-sm font-medium text-gray-800 shadow-sm">
          Trang <span className="text-primary font-semibold">{currentPage}</span> /{" "}
          {totalPages}
        </div>

        {/* Trang sau */}
        <button
          aria-label="Trang sau"
          className={`${btnBase} ${disabledNext ? btnDisabled : btnEnabled}`}
          onClick={() => onChange(Math.min(totalPages, currentPage + 1))}
          disabled={disabledNext}
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Trang cuối */}
        <button
          aria-label="Trang cuối"
          className={`${btnBase} ${disabledNext ? btnDisabled : btnEnabled}`}
          onClick={() => onChange(totalPages)}
          disabled={disabledNext}
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
      </div>

      <div /> {/* placeholder bên phải */}
    </div>
  );
}
