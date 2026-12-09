"use client";

import {
  Activity, Award, BarChart3, Bell, BookOpen, Brain, Briefcase, Check, ChevronLeft, ChevronRight,
  Clock, Compass, Crown, Dumbbell, Flame, Footprints, GraduationCap, Hand, Hash, Heart, Home,
  ImageOff, Info, Library, MapPin, Menu, MessageCircle, MessagesSquare, Milestone, Moon, Play,
  Repeat, RotateCcw, Search, Settings, Shapes, Siren, Sprout, Star, Sun, Target, Trash2, Trophy,
  Type, User, Users, Utensils, Video, X, Zap, ArrowLeft, ArrowRight, Sparkles, CircleCheck,
  CircleX, Volume2, Eye, EyeOff, Camera, ShieldCheck, Download, Upload, Bookmark, Pencil,
  Smartphone, SquarePlus, Shirt,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  activity: Activity, award: Award, chart: BarChart3, bell: Bell, book: BookOpen, brain: Brain,
  briefcase: Briefcase, check: Check, "chevron-left": ChevronLeft, "chevron-right": ChevronRight,
  clock: Clock, compass: Compass, crown: Crown, dumbbell: Dumbbell, flame: Flame,
  footprints: Footprints, graduation: GraduationCap, hand: Hand, hash: Hash, heart: Heart,
  home: Home, "image-off": ImageOff, info: Info, library: Library, "map-pin": MapPin, menu: Menu,
  messages: MessagesSquare, chat: MessageCircle, milestone: Milestone, moon: Moon, play: Play,
  repeat: Repeat, reset: RotateCcw, search: Search, settings: Settings, shapes: Shapes, siren: Siren,
  sprout: Sprout, star: Star, sun: Sun, target: Target, trash: Trash2, trophy: Trophy, type: Type,
  user: User, users: Users, utensils: Utensils, video: Video, close: X, zap: Zap,
  "arrow-left": ArrowLeft, "arrow-right": ArrowRight, sparkles: Sparkles, "check-circle": CircleCheck,
  "x-circle": CircleX, sound: Volume2, eye: Eye, "eye-off": EyeOff, camera: Camera, shield: ShieldCheck,
  download: Download, upload: Upload, bookmark: Bookmark, pencil: Pencil,
  smartphone: Smartphone, install: SquarePlus, shirt: Shirt,
};

export function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const Cmp = MAP[name] ?? Sparkles;
  return <Cmp className={className} aria-hidden="true" />;
}
