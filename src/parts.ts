export const parts = {
  front: [
    'Painel frontal',
    'Acabamento curvo com legendas para os nove indicadores de estado. A faixa frontal protege os difusores de luz.',
  ],
  leds: [
    'Indicadores LED',
    'Exibem alimentação, sincronismo DOCSIS, conexão, redes sem fio, linhas telefônicas e WPS. Use a aba Informações para simular os estados.',
  ],
  right: [
    'Carcaça direita',
    'Aberturas inferiores e superiores permitem a circulação de ar por convecção. A área central contém um rebaixo para identificação.',
  ],
  left: [
    'Carcaça esquerda',
    'Painel lateral ventilado, com encaixes para fixação. Mantenha as aberturas livres para a saída do ar quente.',
  ],
  top: [
    'Grade superior',
    'As fendas longitudinais permitem a saída de ar quente pela parte superior do gabinete.',
  ],
  wps: ['Botão WPS', 'Inicia o pareamento de dispositivos Wi-Fi compatíveis pelo método de botão.'],
  base: [
    'Base de apoio',
    'O perfil alargado mantém o equipamento na vertical. Os pés separam a base da superfície de apoio.',
  ],
  rear: [
    'Painel traseiro',
    'Reúne as interfaces de rede, telefonia, RF e alimentação, além da porta USB e do acesso ao reset.',
  ],
  lan1: ['Ethernet 1', 'Porta LAN RJ45 com taxa nominal de até 1 Gb/s para rede local.'],
  lan2: ['Ethernet 2', 'Porta LAN RJ45 com taxa nominal de até 1 Gb/s para rede local.'],
  lan3: ['Ethernet 3', 'Porta LAN RJ45 com taxa nominal de até 1 Gb/s para rede local.'],
  lan4: [
    'Ethernet 4',
    'Porta LAN RJ45 de até 2,5 Gb/s. A taxa negociada depende do cabo e do dispositivo conectado.',
  ],
  reset: ['Reset', 'Acesso recuado ao botão de redefinição do gateway.'],
  usb: [
    'Porta USB',
    'Conector USB tipo A. O manual da variante Claro não atribui uma função específica a esta porta.',
  ],
  tel1: ['Telefonia 1', 'Conector RJ11 para um telefone analógico na primeira linha do serviço de voz.'],
  tel2: [
    'Telefonia 2',
    'Conector RJ11 para a segunda linha telefônica, quando provisionada pela operadora.',
  ],
  rf: [
    'Entrada coaxial',
    'Conector F de 75 Ω para o cabo coaxial da operadora. Conduz os sinais de recepção e transmissão do enlace DOCSIS.',
  ],
  power: ['Alimentação', 'Conector de corrente contínua para a fonte externa do gateway.'],
  board: [
    'Placa de circuito',
    'A placa de circuito impresso interliga os circuitos digitais, os estágios de radiofrequência e a alimentação.',
  ],
  chip: ['Processador', 'Representa o processamento de pacotes e o controle das interfaces do gateway.'],
  memory: [
    'Memória',
    'Circuitos de memória usados para armazenar dados de trabalho durante o processamento.',
  ],
  radio: [
    'Módulos de RF',
    'As blindagens metálicas ajudam a reduzir interferências entre os circuitos de radiofrequência e a eletrônica digital.',
  ],
  supply: [
    'Reguladores de tensão',
    'Conversores, indutores e capacitores regulam e filtram a alimentação dos circuitos da placa.',
  ],
  cooler: [
    'Dissipador principal',
    'Aletas metálicas aumentam a superfície de troca térmica e conduzem o calor do processador para o ar.',
  ],
  secondary: ['Dissipador auxiliar', 'Dissipa o calor de um segundo circuito por convecção natural.'],
  ant1: [
    'Antena interna A',
    'Elemento impresso para transmissão e recepção Wi-Fi, ligado ao estágio de rádio por um cabo coaxial fino.',
  ],
  ant2: [
    'Antena interna B',
    'Outro elemento radiante representa a diversidade espacial de um sistema Wi-Fi com múltiplas antenas.',
  ],
} as const
export type Part = keyof typeof parts
export const ids = Object.keys(parts) as Part[]
export const inside = (id: Part) => ids.indexOf(id) >= ids.indexOf('board')
export const housing = new Set<Part>(['right', 'left', 'rear', 'top', 'base', 'front'])
export const labels = ['WPS', 'TEL2', 'TEL1', '5GHz', '2.4GHz', 'Online', 'US', 'DS', 'POWER']
export const indicators = [
  'WPS',
  'Telefone 2',
  'Telefone 1',
  'Wi-Fi 5 GHz',
  'Wi-Fi 2,4 GHz',
  'Online',
  'Upstream',
  'Downstream',
  'Energia',
]
export const profiles = {
  'Operação normal': '001111111',
  Sincronizando: '000110221',
  'Sem sinal de RF': '000110001',
  'Tráfego Wi-Fi': '001221111',
  'Pareamento WPS': '201111111',
  'Chamada em curso': '002111111',
}
