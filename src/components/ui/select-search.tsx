"use client"

import * as React from "react"
import { Check, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Label } from "@radix-ui/react-label"
import { notEmpty } from "../../utils/string-utils"
import { ValidationError } from "./validation-error"

interface AutocompleteProps {
  label?: any
  placeholder?: string
  value: string | null
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  showAllOption?: boolean
  isDisable?: boolean
  isError?: boolean
  errorMessage?: string
  className?: string
}

export function SelectSearch({
  label,
  placeholder,
  value,
  onChange,
  options,
  showAllOption,
  isDisable = false,
  isError = false,
  errorMessage = "",
  className = ""
}: AutocompleteProps) {
  const [open, setOpen] = React.useState(false)
  const [inputValue, setInputValue] = React.useState("")
  const optionRefs = React.useRef<Record<string, HTMLDivElement | null>>({})

  React.useEffect(() => {
    if (value) {
      const opt = options.find(o => o.value === value)
      setInputValue(opt ? opt.label : "")
      if (value === "all") setInputValue("Tất cả")
    } else {
      setInputValue("")
    }
  }, [value, options])

  React.useEffect(() => {
    if (open && value) {
      requestAnimationFrame(() => {
        optionRefs.current[value]?.scrollIntoView({ block: "center", behavior: "auto" })
      })
    }
  }, [open, value])

  const filteredOptions = React.useMemo(() => {
    if (!inputValue) return options;

    const selectedOption = options.find(o => o.value === value);
    if (selectedOption && selectedOption.label === inputValue) {
      return options;
    }

    return options.filter(opt =>
      opt.label.toLowerCase().includes(inputValue.toLowerCase())
    );
  }, [inputValue, options, value]);

  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label && <label className="text-sm font-medium">{label}</label>}</Label>
      <div
        className={cn(
          "space-y-2 relative",
          isError && "border-red-500 focus:border-red-500 focus:ring-red-500",
          isDisable && "bg-gray-100 cursor-not-allowed opacity-60"
        )}
      >
        {/* Input */}
        <Input
          placeholder={placeholder || "Chọn..."}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isDisable}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />

        {/* Reset button */}
        {notEmpty(inputValue) && !isDisable && (
          <button
            type="button"
            onClick={() => {
              setInputValue("")
              onChange("")
            }}
            className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Dropdown */}
        {open && !isDisable && (
          <div className="absolute z-10 w-full mt-1 rounded-md border bg-white shadow-md">
            <Command>
              <CommandList className="max-h-48 overflow-y-auto">
                <CommandEmpty>Không tìm thấy.</CommandEmpty>
                <CommandGroup>
                  {showAllOption && (
                    <CommandItem
                      key="all"
                      value="Tất cả"
                      ref={(el) => { optionRefs.current["all"] = el; }}
                      onMouseDown={() => {
                        onChange("all")
                        setInputValue("Tất cả")
                        setOpen(false)
                      }}
                    >
                      <Check
                        className={cn("mr-2 h-4 w-4", value === "all" ? "opacity-100" : "opacity-0")}
                      />
                      Tất cả
                    </CommandItem>
                  )}
                  {filteredOptions.map((opt) => (
                    <CommandItem
                      key={opt.value}
                      value={opt.label}
                      ref={(el) => { optionRefs.current[opt.value] = el; }}
                      onMouseDown={() => {
                        onChange(opt.value)
                        setInputValue(opt.label)
                        setOpen(false)
                      }}
                      className={cn(
                        "cursor-pointer px-2 py-1 rounded-md transition-colors",
                        "hover:bg-[var(--primary)]/10 hover:text-[var(--primary)]",
                        value === opt.value && "bg-[var(--primary)]/20 text-[var(--primary)] font-medium"
                      )}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          value === opt.value ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {opt.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </div>
        )}
      </div>

      <ValidationError show={isError} message={errorMessage} />
    </div>
  )
}
