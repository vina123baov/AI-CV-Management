import { SelectItem } from "@/components/ui/select"

export const renderSelectItems = (items: any[], loading: boolean) => {
    if (loading) {
      return (
        <SelectItem value="loading" disabled>
          Đang tải dữ liệu...
        </SelectItem>
      )
    }

    if (!items || items.length === 0) {
      return (
        <SelectItem value="empty" disabled>
          Không có dữ liệu
        </SelectItem>
      )
    }

    return items.map((item) => (
      <SelectItem key={item.id} value={item.id}>
        {item.name}
      </SelectItem>
    ))
  }