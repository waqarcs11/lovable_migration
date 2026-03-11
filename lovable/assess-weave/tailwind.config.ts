import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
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
				// Assessment category colors
				objectives: 'hsl(var(--objectives))',
				team: 'hsl(var(--team))',
				'analytics-needs': 'hsl(var(--analytics-needs))',
				'business-cases': 'hsl(var(--business-cases))',
				'data-structure': 'hsl(var(--data-structure))',
				ai: 'hsl(var(--ai))',
				governance: 'hsl(var(--governance))',
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				}
			},
			backgroundImage: {
				'gradient-primary': 'var(--gradient-primary)',
				'gradient-card': 'var(--gradient-card)'
			},
			boxShadow: {
				'elegant': 'var(--shadow-elegant)'
			},
			transitionProperty: {
				'smooth': 'var(--transition-smooth)'
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				'fade-in': {
					from: {
						opacity: '0',
						transform: 'translateY(10px)'
					},
					to: {
						opacity: '1',
						transform: 'translateY(0)'
					}
				},
				'confetti-fall': {
					'0%': {
						transform: 'translateY(0) rotateZ(0deg) rotateX(0deg)',
						opacity: '1'
					},
					'25%': {
						transform: 'translateY(25vh) rotateZ(90deg) rotateX(180deg) translateX(20px)'
					},
					'50%': {
						transform: 'translateY(50vh) rotateZ(180deg) rotateX(360deg) translateX(-10px)'
					},
					'75%': {
						transform: 'translateY(75vh) rotateZ(270deg) rotateX(540deg) translateX(15px)',
						opacity: '0.7'
					},
					'100%': {
						transform: 'translateY(110vh) rotateZ(360deg) rotateX(720deg)',
						opacity: '0'
					}
				},
				'sparkle': {
					'0%, 100%': {
						opacity: '0',
						transform: 'scale(0)'
					},
					'50%': {
						opacity: '1',
						transform: 'scale(1)'
					}
				},
				'heart-float': {
					'0%': {
						transform: 'translateY(0) scale(0)',
						opacity: '0'
					},
					'10%': {
						opacity: '1',
						transform: 'translateY(-10vh) scale(1)'
					},
					'90%': {
						opacity: '0.8'
					},
					'100%': {
						transform: 'translateY(-120vh) scale(0.5)',
						opacity: '0'
					}
				},
				'star-fall': {
					'0%': {
						transform: 'translateY(0) rotate(0deg) scale(0)',
						opacity: '0'
					},
					'10%': {
						opacity: '1',
						transform: 'translateY(5vh) rotate(45deg) scale(1)'
					},
					'100%': {
						transform: 'translateY(120vh) rotate(360deg) scale(0.3)',
						opacity: '0'
					}
				},
				'firework-burst': {
					'0%': {
						transform: 'scale(0)',
						opacity: '1'
					},
					'50%': {
						transform: 'scale(1.5)',
						opacity: '1'
					},
					'100%': {
						transform: 'scale(2)',
						opacity: '0'
					}
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'fade-in': 'fade-in 0.5s ease-out',
				'confetti-fall': 'confetti-fall var(--duration, 3s) ease-out forwards',
				'sparkle': 'sparkle var(--duration, 1s) ease-in-out infinite',
				'heart-float': 'heart-float var(--duration, 4s) ease-out forwards',
				'star-fall': 'star-fall var(--duration, 2.5s) ease-out forwards',
				'firework-burst': 'firework-burst var(--duration, 1s) ease-out forwards'
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;