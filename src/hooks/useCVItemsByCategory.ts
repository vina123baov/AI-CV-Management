import { useEffect, useState, useCallback } from "react"
import { supabase } from "@/lib/supabaseClient"

export type CVItem = {
  id: string
  name: string
  slug: string
  category_id: string
  sort_order?: number
  is_active?: boolean
}

export function useCVItemsByCategory(categoryType: string) {
  const [items, setItems] = useState<CVItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchItems = useCallback(async () => {
    if (!categoryType) return

    setLoading(true)
    setError(null)

    try {
      const { data: category, error: catErr } = await supabase
        .from("cv_categories")
        .select("id")
        .eq("type", categoryType)
        .single()

      if (catErr || !category) {
        throw new Error(`Category not found: ${categoryType}`)
      }

      const { data, error } = await supabase
        .from("cv_items")
        .select("id, name, slug, category_id, sort_order")
        .eq("category_id", category.id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })

      if (error) throw error

      setItems(data || [])
    } catch (err: any) {
      console.error("useCVItemsByCategory error:", err)
      setError(err.message)
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [categoryType])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  return {
    items,
    loading,
    error,
    refetch: fetchItems,
  }
}
