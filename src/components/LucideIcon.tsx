import React from 'react';
import {
  Briefcase,
  Palette,
  Calculator,
  FileText,
  Cloud,
  Cpu,
  Github,
  BookOpen,
  Globe,
  Smartphone,
  Link,
  Sparkles,
  Layers,
  Settings,
  Shield,
  Key,
  Folder,
  File,
  Play,
  Terminal,
  User,
  Users,
  LogOut,
  LogIn,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Lock,
  Mail,
  PlusCircle,
  ArrowRight,
  Search,
  Eye,
  EyeOff,
  Check,
  X,
  LucideProps
} from 'lucide-react';

const iconMap: Record<string, React.ComponentType<LucideProps>> = {
  Briefcase,
  Palette,
  Calculator,
  FileText,
  Cloud,
  Cpu,
  Github,
  BookOpen,
  Globe,
  Smartphone,
  Link,
  Sparkles,
  Layers,
  Settings,
  Shield,
  Key,
  Folder,
  File,
  Play,
  Terminal,
  User,
  Users,
  LogOut,
  LogIn,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Lock,
  Mail,
  PlusCircle,
  ArrowRight,
  Search,
  Eye,
  EyeOff,
  Check,
  X
};

interface LucideIconProps {
  name: string;
  className?: string;
  size?: number | string;
  [key: string]: any;
}

export default function LucideIcon({ name, ...props }: LucideIconProps) {
  if (name && (name.startsWith('data:image/') || name.startsWith('http://') || name.startsWith('https://'))) {
    return (
      <img
        src={name}
        alt="Icon"
        className={props.className}
        style={{ 
          width: props.size || '100%', 
          height: props.size || '100%', 
          objectFit: 'contain', 
          backgroundColor: 'transparent' 
        }}
        referrerPolicy="no-referrer"
      />
    );
  }
  const IconComponent = iconMap[name] || Globe; // Default to Globe if icon not found
  return <IconComponent {...props} />;
}
