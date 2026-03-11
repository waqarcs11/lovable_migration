import { useState, useEffect, useRef } from "react"
import { BarChart3, CheckSquare, BookOpen, Target, Building, LogOut, Settings2, ClipboardList, Presentation, CreditCard, Library, Pin, PinOff } from "lucide-react"
import { NavLink, useLocation } from "react-router-dom"
import { useAuth } from "@/hooks/useAuth"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { GlobalSearch } from "@/components/GlobalSearch"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar"

interface NavItem {
  title: string;
  url: string;
  icon: any;
  badge?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: "Assess",
    items: [
      { title: "Dashboard", url: "/dashboard", icon: BarChart3 },
      { title: "Assessment", url: "/assessment", icon: CheckSquare },
      { title: "Metrics", url: "/metrics", icon: Library },
    ],
  },
  {
    label: "Build",
    items: [
      { title: "Initiatives", url: "/initiatives", icon: Target },
      { title: "Playbooks", url: "/playbook", icon: BookOpen },
      { title: "Survey", url: "/survey", icon: ClipboardList },
    ],
  },
  {
    label: "Report",
    items: [
      { title: "Present", url: "/present", icon: Presentation },
    ],
  },
  {
    label: "Settings",
    items: [
      { title: "Organization", url: "/organization", icon: Building },
      { title: "Admin", url: "/admin", icon: Settings2 },
      { title: "Billing", url: "/settings", icon: CreditCard },
    ],
  },
]

export function AppSidebar() {
  const { setOpen, open } = useSidebar()
  const [isHovered, setIsHovered] = useState(false)
  const [isPinned, setIsPinned] = useState(false)
  const sidebarRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const currentPath = location.pathname
  const { user, signOut } = useAuth()

  const getNavCls = ({ isActive }: { isActive: boolean }) => {
    const baseClasses = "transition-all duration-200 flex items-center w-full px-3 py-2 rounded-md"
    if (isActive) {
      return `${baseClasses} bg-primary/10 text-primary font-semibold border-l-2 border-primary`
    }
    return `${baseClasses} text-muted-foreground hover:text-foreground hover:bg-accent/50`
  }

  const handleMouseEnter = () => {
    if (!isPinned) {
      setIsHovered(true)
      setOpen(true)
    }
  }

  const handleMouseLeave = () => {
    if (!isPinned) {
      setIsHovered(false)
      setOpen(false)
    }
  }

  const handleNavClick = () => {
    if (!isPinned) {
      setOpen(false)
      setIsHovered(false)
    }
  }

  const togglePin = () => {
    const next = !isPinned
    setIsPinned(next)
    setOpen(next)
  }

  const handleSignOut = async () => {
    await signOut()
  }

  const getUserInitials = () => {
    if (!user?.email) return 'U'
    return user.email.charAt(0).toUpperCase()
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!isPinned && sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        setOpen(false)
        setIsHovered(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [setOpen, isPinned])

  const renderNavItem = (item: NavItem) => {
    const link = (
      <NavLink
        to={item.url}
        end
        className={getNavCls}
        onClick={handleNavClick}
      >
        <item.icon className={`h-5 w-5 shrink-0 ${open ? 'mr-3' : 'mx-auto'}`} />
        {open && (
          <span className="font-medium flex items-center gap-2">
            {item.title}
            {item.badge && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                {item.badge}
              </Badge>
            )}
          </span>
        )}
      </NavLink>
    )

    // When collapsed, wrap in tooltip
    if (!open) {
      return (
        <Tooltip key={item.title} delayDuration={0}>
          <TooltipTrigger asChild>
            <SidebarMenuButton asChild>{link}</SidebarMenuButton>
          </TooltipTrigger>
          <TooltipContent side="right" className="font-medium">
            {item.title}
          </TooltipContent>
        </Tooltip>
      )
    }

    return <SidebarMenuButton asChild>{link}</SidebarMenuButton>
  }

  return (
    <div
      ref={sidebarRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Sidebar
        className={open ? "w-48" : "w-14"}
        collapsible="icon"
      >
        <SidebarContent>
          {/* Brand + Pin */}
          <div className="px-3 pt-4 pb-2 flex items-center justify-between">
            {open ? (
              <>
                <span className="text-sm font-bold text-foreground tracking-tight">DataTools Pro</span>
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-foreground"
                      onClick={togglePin}
                    >
                      {isPinned ? <Pin className="h-3.5 w-3.5" /> : <PinOff className="h-3.5 w-3.5" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="right">{isPinned ? "Unpin sidebar" : "Pin sidebar"}</TooltipContent>
                </Tooltip>
              </>
            ) : (
              <div className="flex justify-center w-full">
                <img src="/favicon.png" alt="DataTools Pro" className="h-6 w-6" />
              </div>
            )}
          </div>

          {/* Global Search */}
          <GlobalSearch isExpanded={open} />

          {/* Grouped Navigation */}
          {navGroups.map((group) => (
            <SidebarGroup key={group.label}>
              {open && (
                <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/60 px-3 pb-1">
                  {group.label}
                </SidebarGroupLabel>
              )}
              {!open && group.label !== "Assess" && (
                <div className="mx-3 my-1 border-t border-border/50" />
              )}
              <SidebarGroupContent>
                <SidebarMenu className={`space-y-0.5 ${open ? 'px-2' : ''}`}>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      {renderNavItem(item)}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter>
          <div className="p-2 border-t">
            {open ? (
              <>
                <div className="flex items-center gap-3 mb-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-medium truncate">{user?.email}</p>
                    <p className="text-xs text-muted-foreground">Your Workspace</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full gap-2"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full p-2"
                    onClick={handleSignOut}
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Sign Out</TooltipContent>
              </Tooltip>
            )}
          </div>
        </SidebarFooter>
      </Sidebar>
    </div>
  )
}
