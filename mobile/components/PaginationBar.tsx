import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "@/lib/theme";

const MAX_VISIBLE_PAGES = 5;
const HALF_VISIBLE = Math.floor(MAX_VISIBLE_PAGES / 2);

export function getVisiblePageNumbers(page: number, totalPages: number): number[] {
  const safeTotal = Math.max(1, totalPages);
  const maxVisible = Math.min(MAX_VISIBLE_PAGES, safeTotal);

  let start: number;
  if (page <= HALF_VISIBLE) {
    start = 1;
  } else {
    const end = Math.min(safeTotal, page + HALF_VISIBLE);
    start = Math.max(1, end - maxVisible + 1);
  }

  return Array.from({ length: maxVisible }, (_, i) => start + i);
}

interface PaginationBarProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}

export function PaginationBar({ page, totalPages, onPageChange }: PaginationBarProps) {
  const pages = getVisiblePageNumbers(page, totalPages);

  return (
    <View style={styles.container}>
      <View style={styles.navRow}>
        <Pressable
          disabled={page <= 1}
          onPress={() => onPageChange(Math.max(1, page - 1))}
          accessibilityLabel="Previous page"
          style={[styles.circleBtn, page <= 1 && styles.disabled]}
        >
          <Ionicons name="chevron-back" size={14} color={Colors.textSecondary} />
        </Pressable>

        <View style={styles.numbersRow}>
          {pages.map((p) => {
            const active = p === page;
            return (
              <Pressable
                key={p}
                onPress={() => onPageChange(p)}
                style={[styles.circleBtn, active && styles.circleBtnActive]}
              >
                <Text style={[styles.circleText, active && styles.circleTextActive]}>{p}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          disabled={page >= totalPages}
          onPress={() => onPageChange(page + 1)}
          accessibilityLabel="Next page"
          style={[styles.circleBtn, page >= totalPages && styles.disabled]}
        >
          <Ionicons name="chevron-forward" size={14} color={Colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    alignItems: "center",
  },
  navRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  disabled: {
    opacity: 0.4,
  },
  numbersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  circleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  circleBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  circleText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  circleTextActive: {
    color: Colors.primaryForeground,
    fontWeight: "800",
  },
});
