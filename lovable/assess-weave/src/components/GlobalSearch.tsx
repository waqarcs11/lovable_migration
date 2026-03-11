import { useState, useEffect, useRef } from "react";
import { Search, Target, BookOpen, Layers, Building, Tag, X, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface SearchResult {
  id: string;
  type: "initiative" | "module" | "category" | "lob" | "topic";
  title: string;
  subtitle?: string;
  url: string;
}

const typeConfig = {
  initiative: { icon: Target, label: "Initiative", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  module: { icon: BookOpen, label: "Module", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
  category: { icon: Layers, label: "Category", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  lob: { icon: Building, label: "Line of Business", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  topic: { icon: Tag, label: "Topic", color: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" },
};

interface GlobalSearchProps {
  isExpanded: boolean;
}

export function GlobalSearch({ isExpanded }: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const searchResults = await performSearch(query);
        setResults(searchResults);
        setIsOpen(searchResults.length > 0);
        setSelectedIndex(0);
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
        break;
      case "Enter":
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        }
        break;
      case "Escape":
        setIsOpen(false);
        inputRef.current?.blur();
        break;
    }
  };

  const handleSelect = (result: SearchResult) => {
    navigate(result.url);
    setQuery("");
    setIsOpen(false);
  };

  const performSearch = async (searchQuery: string): Promise<SearchResult[]> => {
    const lowerQuery = searchQuery.toLowerCase();
    const allResults: SearchResult[] = [];

    // Search initiatives
    const { data: initiatives } = await supabase
      .from("initiatives")
      .select("id, title, description, status")
      .or(`title.ilike.%${lowerQuery}%,description.ilike.%${lowerQuery}%`)
      .limit(5);

    if (initiatives) {
      allResults.push(
        ...initiatives.map((i) => ({
          id: i.id,
          type: "initiative" as const,
          title: i.title,
          subtitle: i.status,
          url: `/initiatives?highlight=${i.id}`,
        }))
      );
    }

    // Search playbook modules
    const { data: modules } = await supabase
      .from("playbook_modules")
      .select("id, module_name, category, playbook_id")
      .or(`module_name.ilike.%${lowerQuery}%,category.ilike.%${lowerQuery}%`)
      .limit(5);

    if (modules) {
      allResults.push(
        ...modules.map((m) => ({
          id: m.id,
          type: "module" as const,
          title: m.module_name,
          subtitle: m.category,
          url: `/assessment?module=${m.id}`,
        }))
      );
    }

    // Search categories
    const { data: categories } = await supabase
      .from("categories")
      .select("id, name, category_type, description")
      .or(`name.ilike.%${lowerQuery}%,description.ilike.%${lowerQuery}%`)
      .limit(5);

    if (categories) {
      allResults.push(
        ...categories.map((c) => ({
          id: c.id,
          type: "category" as const,
          title: c.name,
          subtitle: c.category_type.replace(/_/g, " "),
          url: `/organization?tab=${c.category_type}&highlight=${c.id}`,
        }))
      );
    }

    // Search lines of business
    const { data: lobs } = await supabase
      .from("lines_of_business")
      .select("id, name, description")
      .or(`name.ilike.%${lowerQuery}%,description.ilike.%${lowerQuery}%`)
      .limit(3);

    if (lobs) {
      allResults.push(
        ...lobs.map((l) => ({
          id: l.id,
          type: "lob" as const,
          title: l.name,
          subtitle: l.description?.substring(0, 50),
          url: `/organization?highlight=${l.id}`,
        }))
      );
    }

    // Search topics
    const { data: topics } = await supabase
      .from("topics")
      .select("id, name, description")
      .or(`name.ilike.%${lowerQuery}%,description.ilike.%${lowerQuery}%`)
      .limit(3);

    if (topics) {
      allResults.push(
        ...topics.map((t) => ({
          id: t.id,
          type: "topic" as const,
          title: t.name,
          subtitle: t.description?.substring(0, 50),
          url: `/organization?tab=topic&highlight=${t.id}`,
        }))
      );
    }

    return allResults.slice(0, 10); // Limit total results
  };

  if (!isExpanded) {
    return (
      <div className="flex justify-center p-2">
        <Search className="h-5 w-5 text-muted-foreground" />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative px-2 mb-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          placeholder="Search..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => query && results.length > 0 && setIsOpen(true)}
          className="pl-9 pr-8 h-9 text-sm bg-muted/50 border-transparent focus:border-border focus:bg-background"
        />
        {query && (
          <button
            onClick={() => {
              setQuery("");
              setResults([]);
              setIsOpen(false);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <X className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Results dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute z-50 left-2 right-2 mt-1 bg-popover border rounded-md shadow-lg overflow-hidden">
          <ScrollArea className="max-h-80">
            <div className="py-1">
              {results.map((result, index) => {
                const config = typeConfig[result.type];
                const Icon = config.icon;

                return (
                  <button
                    key={`${result.type}-${result.id}`}
                    onClick={() => handleSelect(result)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-accent transition-colors",
                      index === selectedIndex && "bg-accent"
                    )}
                  >
                    <Icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{result.title}</p>
                      {result.subtitle && (
                        <p className="text-xs text-muted-foreground truncate">
                          {result.subtitle}
                        </p>
                      )}
                    </div>
                    <Badge variant="secondary" className={cn("text-[10px] px-1.5 py-0 flex-shrink-0", config.color)}>
                      {config.label}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Empty state */}
      {isOpen && query && results.length === 0 && !isSearching && (
        <div className="absolute z-50 left-2 right-2 mt-1 bg-popover border rounded-md shadow-lg p-4">
          <p className="text-sm text-muted-foreground text-center">
            No results found for "{query}"
          </p>
        </div>
      )}
    </div>
  );
}
