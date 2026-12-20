import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
  	container: {
  		center: true,
  		padding: '1rem',
  		screens: {
  			'2xl': '1400px'
  		}
  	},
  	extend: {
  		colors: {
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			success: {
  				DEFAULT: 'hsl(var(--success))',
  				foreground: 'hsl(var(--success-foreground))'
  			},
  			warning: {
  				DEFAULT: 'hsl(var(--warning))',
  				foreground: 'hsl(var(--warning-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			},
  			surface: {
  				elevated: 'hsl(var(--surface-elevated))',
  				sunken: 'hsl(var(--surface-sunken))'
  			},
  			text: {
  				primary: 'hsl(var(--text-primary))',
  				secondary: 'hsl(var(--text-secondary))',
  				tertiary: 'hsl(var(--text-tertiary))'
  			},
  			divider: 'hsl(var(--divider))'
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)',
  			xl: '1rem',
  			'2xl': '1.25rem'
  		},
  		fontSize: {
  			'2xs': [
  				'0.625rem',
  				{
  					lineHeight: '0.875rem'
  				}
  			]
  		},
  		spacing: {
  			'safe-bottom': 'env(safe-area-inset-bottom, 0)',
  			'safe-top': 'env(safe-area-inset-top, 0)'
  		},
  		boxShadow: {
  			xs: 'var(--shadow-xs)',
  			card: 'var(--shadow-card)',
  			sm: 'var(--shadow-sm)',
  			md: 'var(--shadow-md)',
  			lg: 'var(--shadow-lg)',
  			xl: 'var(--shadow-xl)',
  			glow: 'var(--shadow-glow)',
  			inset: 'var(--shadow-inset)',
  			'2xs': 'var(--shadow-2xs)',
  			'2xl': 'var(--shadow-2xl)'
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0',
  					opacity: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)',
  					opacity: '1'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)',
  					opacity: '1'
  				},
  				to: {
  					height: '0',
  					opacity: '0'
  				}
  			},
  			'slide-up': {
  				from: {
  					transform: 'translateY(100%)',
  					opacity: '0'
  				},
  				to: {
  					transform: 'translateY(0)',
  					opacity: '1'
  				}
  			},
  			'slide-down': {
  				from: {
  					transform: 'translateY(-10px)',
  					opacity: '0'
  				},
  				to: {
  					transform: 'translateY(0)',
  					opacity: '1'
  				}
  			},
  			'fade-in': {
  				from: {
  					opacity: '0'
  				},
  				to: {
  					opacity: '1'
  				}
  			},
  			'fade-out': {
  				from: {
  					opacity: '1'
  				},
  				to: {
  					opacity: '0'
  				}
  			},
  			'scale-in': {
  				from: {
  					transform: 'scale(0.95)',
  					opacity: '0'
  				},
  				to: {
  					transform: 'scale(1)',
  					opacity: '1'
  				}
  			},
  			'scale-out': {
  				from: {
  					transform: 'scale(1)',
  					opacity: '1'
  				},
  				to: {
  					transform: 'scale(0.95)',
  					opacity: '0'
  				}
  			},
  			'pulse-subtle': {
  				'0%, 100%': {
  					opacity: '1'
  				},
  				'50%': {
  					opacity: '0.7'
  				}
  			},
  			'expand': {
  				from: {
  					transform: 'scaleY(0)',
  					opacity: '0',
  					transformOrigin: 'top'
  				},
  				to: {
  					transform: 'scaleY(1)',
  					opacity: '1',
  					transformOrigin: 'top'
  				}
  			},
  			'collapse': {
  				from: {
  					transform: 'scaleY(1)',
  					opacity: '1',
  					transformOrigin: 'top'
  				},
  				to: {
  					transform: 'scaleY(0)',
  					opacity: '0',
  					transformOrigin: 'top'
  				}
  			},
  			'slide-in-right': {
  				from: {
  					transform: 'translateX(100%)',
  					opacity: '0'
  				},
  				to: {
  					transform: 'translateX(0)',
  					opacity: '1'
  				}
  			},
  			'slide-out-right': {
  				from: {
  					transform: 'translateX(0)',
  					opacity: '1'
  				},
  				to: {
  					transform: 'translateX(100%)',
  					opacity: '0'
  				}
  			},
  			'slide-in-left': {
  				from: {
  					transform: 'translateX(-100%)',
  					opacity: '0'
  				},
  				to: {
  					transform: 'translateX(0)',
  					opacity: '1'
  				}
  			},
  			'slide-in-bottom': {
  				from: {
  					transform: 'translateY(20px)',
  					opacity: '0'
  				},
  				to: {
  					transform: 'translateY(0)',
  					opacity: '1'
  				}
  			},
  			'bounce-subtle': {
  				'0%, 100%': {
  					transform: 'translateY(0)'
  				},
  				'50%': {
  					transform: 'translateY(-2px)'
  				}
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.25s cubic-bezier(0.33, 1, 0.68, 1)',
  			'accordion-up': 'accordion-up 0.2s cubic-bezier(0.33, 1, 0.68, 1)',
  			'slide-up': 'slide-up 0.3s cubic-bezier(0.33, 1, 0.68, 1)',
  			'slide-down': 'slide-down 0.25s cubic-bezier(0.33, 1, 0.68, 1)',
  			'fade-in': 'fade-in 0.2s cubic-bezier(0.33, 1, 0.68, 1)',
  			'fade-out': 'fade-out 0.15s cubic-bezier(0.33, 1, 0.68, 1)',
  			'scale-in': 'scale-in 0.2s cubic-bezier(0.33, 1, 0.68, 1)',
  			'scale-out': 'scale-out 0.15s cubic-bezier(0.33, 1, 0.68, 1)',
  			'pulse-subtle': 'pulse-subtle 2s ease-in-out infinite',
  			'expand': 'expand 0.25s cubic-bezier(0.33, 1, 0.68, 1)',
  			'collapse': 'collapse 0.2s cubic-bezier(0.33, 1, 0.68, 1)',
  			'slide-in-right': 'slide-in-right 0.3s cubic-bezier(0.33, 1, 0.68, 1)',
  			'slide-out-right': 'slide-out-right 0.25s cubic-bezier(0.33, 1, 0.68, 1)',
  			'slide-in-left': 'slide-in-left 0.3s cubic-bezier(0.33, 1, 0.68, 1)',
  			'slide-in-bottom': 'slide-in-bottom 0.3s cubic-bezier(0.33, 1, 0.68, 1)',
  			'bounce-subtle': 'bounce-subtle 0.5s cubic-bezier(0.33, 1, 0.68, 1)'
  		},
  		fontFamily: {
  			sans: [
  				'Geist',
  				'ui-sans-serif',
  				'system-ui',
  				'-apple-system',
  				'sans-serif'
  			],
  			mono: [
  				'Geist Mono',
  				'ui-monospace',
  				'SFMono-Regular',
  				'Menlo',
  				'monospace'
  			]
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
