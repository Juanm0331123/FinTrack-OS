// Glosario de las ayudas «?»: un solo lugar para explicar cada término con palabras simples.
export const HELP_TEXTS = {
    accumulatedSavings: {
        body: 'La suma del ahorro de cada mes del año, mes tras mes. Te muestra cuánto llevas guardado.',
        title: 'Ahorro acumulado',
    },
    annualExpenses: {
        body: 'La suma del total de gastos de cada mes del año. Las suscripciones salen de las filas en categorías de tipo Suscripción.',
        title: 'Gastos del año',
    },
    available: {
        body: 'Tu ingreso neto menos el total de gastos. Es la plata que te queda libre en el mes.',
        title: 'Disponible',
    },
    benefits: {
        body: 'Lo que te descuentan del salario para salud y pensión. Se calcula con el porcentaje de Configuración, salvo que escribas el valor a mano en el mes.',
        title: 'Prestaciones',
    },
    biweeklyExpenses: {
        body: 'Lo que sale de este pago: los gastos con día en esta quincena y la mitad de tus bolsillos. La 1.ª quincena también lleva los gastos sin día.',
        title: 'Gastos de la quincena',
    },
    biweeklyLeft: {
        body: 'Lo que te llega en esta quincena menos sus gastos. En la 2.ª quincena termina en el disponible del mes.',
        title: 'Te queda',
    },
    categoryKind: {
        body: 'Las suscripciones se cobran solas cada mes (streaming, música, apps) y suman en la columna Suscripciones del resumen anual. Un gasto cuenta en el total del mes como cualquier otro.',
        title: 'Gasto o suscripción',
    },
    cushion: {
        body: 'Lo que quieres conservar siempre en el disponible por si surge un imprevisto. El mes cumple la meta cuando el disponible llega a este valor.',
        title: 'Colchón mínimo',
    },
    debtCap: {
        body: 'El máximo que quieres pagarle a esta deuda en el mes. Vacío: sin tope. En 0: el plan no le asigna abono extra.',
        title: 'Tope al mes',
    },
    debtPayments: {
        body: 'Lo que pagaste a deudas en el año: la suma de las filas de la categoría Deuda de cada mes.',
        title: 'Pagos a deudas',
    },
    disabilityIncome: {
        body: 'Si estuviste incapacitado, escribe lo que te pagaron ese mes: ese valor reemplaza al salario, las prestaciones y los descuentos en el cálculo del ingreso.',
        title: 'Salario con incapacidad',
    },
    extraPool: {
        body: 'Lo que puedes abonar de más a tus deudas este mes sin bajar del colchón. El plan lo reparte según la estrategia que elijas.',
        title: 'Bolsa extra',
    },
    leftAfterDebts: {
        body: 'Lo que queda en tu disponible después de los abonos extra que recomienda el plan.',
        title: 'Te queda después de pagar',
    },
    monthSavings: {
        body: 'Lo que pusiste en filas de Ahorro este mes, más el sobrante del mes anterior si lo mandaste a ahorro.',
        title: 'Ahorro del mes',
    },
    netIncome: {
        body: 'Lo que te queda del ingreso del mes después de prestaciones y descuentos, más el sobrante del mes anterior si lo mandaste al disponible.',
        title: 'Ingreso neto',
    },
    previousLeftover: {
        body: 'Lo que te quedó libre el mes pasado. Puedes sumarlo al disponible de este mes o mandarlo a ahorro.',
        title: 'Sobrante del mes anterior',
    },
    strategy: {
        body: 'Decide a qué deuda va primero la plata extra. Mayor interés (avalancha) es la que menos intereses te cobra en total.',
        title: 'Estrategia de prioridad',
    },
    surplus: {
        body: 'Lo que sobra del disponible después de cuidar el colchón. Es lo que el plan de deudas puede usar para abonar de más.',
        title: 'Excedente sobre colchón',
    },
    totalExpenses: {
        body: 'La suma de todas las filas del mes: pagos, bolsillos, ahorro y cuotas de deudas.',
        title: 'Total gastos',
    },
    transportAllowance: {
        body: 'Lo que te pagan aparte del salario para transporte. Escríbelo si aparece en tu desprendible de pago.',
        title: 'Auxilio de transporte',
    },
} as const satisfies Record<string, { body: string; title: string }>

export type HelpTopic = keyof typeof HELP_TEXTS
