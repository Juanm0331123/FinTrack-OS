'use client'

import { CircleHelp } from 'lucide-react'
import { Popover } from 'radix-ui'

import { cn } from '@/shared/lib/utils'
import { HELP_TEXTS, type HelpTopic } from '../lib/help-texts'

// Ayuda «?» que se abre al tocar o hacer clic (un tooltip de hover no existe en celular). Va junto
// a la etiqueta, nunca dentro de un <label>, para no cambiar el nombre accesible del campo. El
// área táctil llega a 44 px con ::after (la convención que mide el arnés) sin mover el diseño.
export function HelpTip({ className, topic }: { className?: string; topic: HelpTopic }) {
    const help = HELP_TEXTS[topic]

    return (
        <Popover.Root>
            <Popover.Trigger asChild>
                <button
                    type="button"
                    aria-label={`Qué es ${help.title.toLocaleLowerCase('es-CO')}`}
                    className={cn(
                        'relative inline-flex size-5 flex-none cursor-pointer items-center justify-center rounded-full align-middle text-ft-ink-3 transition-colors duration-150 focus-ring hover:text-ft-ink after:absolute after:-inset-3 after:content-[""] data-[state=open]:text-ft-primary',
                        className,
                    )}
                >
                    <CircleHelp className="size-4" aria-hidden="true" />
                </button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content
                    side="top"
                    align="start"
                    sideOffset={6}
                    collisionPadding={12}
                    className="finance-theme z-50 w-[min(288px,calc(100vw-24px))] rounded-lg border border-ft-line bg-white p-3.5 text-[13px] leading-5 text-ft-ink-2 shadow-[0_20px_48px_-16px_rgba(16,24,40,0.28)] outline-none motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0"
                >
                    <p className="mb-1 font-semibold text-ft-ink">{help.title}</p>
                    <p>{help.body}</p>
                    <Popover.Arrow className="fill-white" width={12} height={6} />
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    )
}
