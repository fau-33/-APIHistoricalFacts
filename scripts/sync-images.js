const fs = require('node:fs');
const path = require('node:path');
const { fatosHistoricos } = require('../fatos');

const USER_AGENT = 'APIHistoricalFacts/1.0 (https://github.com/fau-33/-APIHistoricalFacts; educational project)';

// Mapeamento explícito { [ano]: "Titulo_do_Artigo_na_Wikipedia" } em PT
const WIKI_TITLES_PT = {
  1920: 'Sufrágio_feminino_nos_Estados_Unidos',
  1921: 'Partido_Comunista_da_China',
  1922: 'Semana_de_Arte_Moderna',
  1923: 'Grande_terremoto_de_Kanto',
  1924: 'Vladimir_Lenin',
  1925: 'John_Logie_Baird',
  1926: 'Televisão_mecânica',
  1927: 'Charles_Lindbergh',
  1928: 'Alexander_Fleming',
  1929: 'Crise_de_1929',
  1930: 'Revolução_de_1930',
  1931: 'Empire_State_Building',
  1932: 'Revolução_Constitucionalista_de_1932',
  1933: 'Adolf_Hitler',
  1934: 'Constituição_brasileira_de_1934',
  1935: 'Intentona_Comunista',
  1936: 'Guerra_Civil_Espanhola',
  1937: 'Estado_Novo_(Brasil)',
  1938: 'Noite_dos_Cristais',
  1939: 'Segunda_Guerra_Mundial',
  1940: 'Batalha_da_Grã-Bretanha',
  1941: 'Ataque_a_Pearl_Harbor',
  1942: 'Batalha_de_Monte_Castello',
  1943: 'Batalha_de_Stalingrado',
  1944: 'Desembarques_da_Normandia',
  1945: 'Dia_da_Vitória_na_Europa',
  1946: 'Constituição_brasileira_de_1946',
  1947: 'Movimento_de_independência_da_Índia',
  1948: 'Declaração_de_Independência_de_Israel',
  1949: 'Proclamação_da_República_Popular_da_China',
  1950: 'Maracanaço',
  1951: 'Getúlio_Vargas',
  1952: 'Isabel_II_do_Reino_Unido',
  1953: 'ADN',
  1954: 'Carta_Testamento',
  1955: 'Rosa_Parks',
  1956: 'Juscelino_Kubitschek',
  1957: 'Sputnik_1',
  1958: 'Copa_do_Mundo_FIFA_de_1958',
  1959: 'Revolução_Cubana',
  1960: 'Brasília',
  1961: 'Iuri_Gagarin',
  1962: 'Copa_do_Mundo_FIFA_de_1962',
  1963: 'Assassinato_de_John_F._Kennedy',
  1964: 'Golpe_de_Estado_no_Brasil_em_1964',
  1965: 'Guerra_do_Vietnã',
  1966: 'Revolução_Cultural_Chinesa',
  1967: 'Christiaan_Barnard',
  1968: 'Maio_de_1968',
  1969: 'Apollo_11',
  1970: 'Pelé',
  1971: 'Intel_4004',
  1972: 'Caso_Watergate',
  1973: 'Crise_petrolífera_de_1973',
  1974: 'Revolução_de_25_de_Abril',
  1975: 'Queda_de_Saigon',
  1976: 'Apple_I',
  1977: 'Star_Wars:_Episódio_IV_–_Uma_Nova_Esperança',
  1978: 'Papa_João_Paulo_II',
  1979: 'Revolução_Iraniana',
  1980: 'Guerra_Irã-Iraque',
  1981: 'IBM_PC',
  1982: 'Guerra_das_Malvinas',
  1983: 'Diretas_Já',
  1984: 'VIH',
  1985: 'Tancredo_Neves',
  1986: 'Acidente_nuclear_de_Chernobil',
  1987: 'Protocolo_de_Montreal',
  1988: 'Constituição_brasileira_de_1988',
  1989: 'Queda_do_Muro_de_Berlim',
  1990: 'Reunificação_da_Alemanha',
  1991: 'Mikhail_Gorbachev',
  1992: 'Impeachment_de_Fernando_Collor',
  1993: 'Tratado_de_Maastricht',
  1994: 'Plano_Real',
  1995: 'Centre_William_Rappard',
  1996: 'Ovelha_Dolly',
  1997: 'Diana,_Princesa_de_Gales',
  1998: 'Googleplex',
  1999: 'Euro',
  2000: 'Problema_do_ano_2000',
  2001: 'Ataques_de_11_de_setembro_de_2001',
  2002: 'Copa_do_Mundo_FIFA_de_2002',
  2003: 'Luiz_Inácio_Lula_da_Silva',
  2004: 'Sismo_e_tsunami_do_Oceano_Índico_de_2004',
  2005: 'Furacão_Katrina',
  2006: 'Twitter',
  2007: 'Steve_Jobs',
  2008: 'Crise_financeira_de_2007–2008',
  2009: 'Barack_Obama',
  2010: 'Sismo_do_Haiti_de_2010',
  2011: 'Primavera_Árabe',
  2012: 'Bóson_de_Higgs',
  2013: 'Jornadas_de_Junho',
  2014: 'Estádio_Jornalista_Mário_Filho',
  2015: 'Conferência_das_Nações_Unidas_sobre_as_Mudanças_Climáticas_de_2015',
  2016: 'Impeachment_de_Dilma_Rousseff',
  2017: 'Eclipse_solar_de_21_de_agosto_de_2017',
  2018: 'Resgate_da_caverna_de_Tham_Luang',
  2019: 'Incêndio_na_Catedral_de_Notre-Dame_de_Paris',
  2020: 'Pandemia_de_COVID-19',
  2021: 'Ataque_ao_Capitólio_dos_Estados_Unidos_em_2021',
  2022: 'Invasão_da_Ucrânia_pela_Rússia',
  2023: 'Organização_Mundial_da_Saúde',
  2024: 'Stade_de_France',
  2025: 'Conferência_das_Nações_Unidas_sobre_as_Mudanças_Climáticas_de_2025',
  2026: 'Copa_do_Mundo_FIFA_de_2026',
};

// Fallback em EN caso o artigo em PT não tenha foto raster válida
const WIKI_TITLES_EN = {
  1920: 'Women%27s_suffrage_in_the_United_States',
  1921: '1st_National_Congress_of_the_Chinese_Communist_Party',
  1922: 'Modern_Art_Week',
  1923: '1923_Great_Kantō_earthquake',
  1924: 'Vladimir_Lenin',
  1925: 'John_Logie_Baird',
  1926: 'Mechanical_television',
  1927: 'Spirit_of_St._Louis',
  1928: 'Alexander_Fleming',
  1929: 'Wall_Street_crash_of_1929',
  1930: 'Brazilian_Revolution_of_1930',
  1931: 'Empire_State_Building',
  1932: 'Constitutionalist_Revolution',
  1933: 'Adolf_Hitler',
  1934: 'Brazilian_Constitution_of_1934',
  1935: 'Brazilian_communist_uprising_of_1935',
  1936: 'Spanish_Civil_War',
  1937: 'Vargas_Era',
  1938: 'Kristallnacht',
  1939: 'World_War_II',
  1940: 'Battle_of_Britain',
  1941: 'Attack_on_Pearl_Harbor',
  1942: 'Brazilian_Expeditionary_Force',
  1943: 'Battle_of_Stalingrad',
  1944: 'Normandy_landings',
  1945: 'Victory_in_Europe_Day',
  1946: 'Constitution_of_Brazil',
  1947: 'Indian_independence_movement',
  1948: 'Israeli_Declaration_of_Independence',
  1949: 'Proclamation_of_the_People%27s_Republic_of_China',
  1950: 'Uruguay_v_Brazil_(1950_FIFA_World_Cup)',
  1951: 'Getúlio_Vargas',
  1952: 'Elizabeth_II',
  1953: 'DNA',
  1954: 'Catete_Palace',
  1955: 'Rosa_Parks',
  1956: 'Juscelino_Kubitschek',
  1957: 'Sputnik_1',
  1958: '1958_FIFA_World_Cup',
  1959: 'Cuban_Revolution',
  1960: 'Brasília',
  1961: 'Yuri_Gagarin',
  1962: '1962_FIFA_World_Cup',
  1963: 'Assassination_of_John_F._Kennedy',
  1964: '1964_Brazilian_coup_d%27état',
  1965: 'Vietnam_War',
  1966: 'Cultural_Revolution',
  1967: 'Christiaan_Barnard',
  1968: 'May_68',
  1969: 'Apollo_11',
  1970: '1970_FIFA_World_Cup',
  1971: 'Intel_4004',
  1972: 'Watergate_scandal',
  1973: '1973_oil_crisis',
  1974: 'Carnation_Revolution',
  1975: 'Fall_of_Saigon',
  1976: 'Apple_I',
  1977: 'Star_Wars_(film)',
  1978: 'Pope_John_Paul_II',
  1979: 'Iranian_Revolution',
  1980: 'Iran–Iraq_War',
  1981: 'IBM_Personal_Computer',
  1982: 'Falklands_War',
  1983: 'Diretas_Já',
  1984: 'HIV',
  1985: 'Tancredo_Neves',
  1986: 'Chernobyl_disaster',
  1987: 'Ozone_depletion',
  1988: 'Ulysses_Guimarães',
  1989: 'Fall_of_the_Berlin_Wall',
  1990: 'German_reunification',
  1991: 'Dissolution_of_the_Soviet_Union',
  1992: 'Fernando_Collor_de_Mello',
  1993: 'Maastricht_Treaty',
  1994: 'Brazilian_real',
  1995: 'Centre_William_Rappard',
  1996: 'Dolly_(sheep)',
  1997: 'Diana,_Princess_of_Wales',
  1998: 'Googleplex',
  1999: 'Euro_banknotes',
  2000: 'Year_2000_problem',
  2001: 'September_11_attacks',
  2002: '2002_FIFA_World_Cup',
  2003: 'Luiz_Inácio_Lula_da_Silva',
  2004: '2004_Indian_Ocean_earthquake_and_tsunami',
  2005: 'Hurricane_Katrina',
  2006: 'Jack_Dorsey',
  2007: 'IPhone_(1st_generation)',
  2008: '2008_financial_crisis',
  2009: 'Barack_Obama',
  2010: '2010_Haiti_earthquake',
  2011: 'Arab_Spring',
  2012: 'Large_Hadron_Collider',
  2013: '2013_protests_in_Brazil',
  2014: '2014_FIFA_World_Cup',
  2015: '2015_United_Nations_Climate_Change_Conference',
  2016: 'Impeachment_of_Dilma_Rousseff',
  2017: 'Solar_eclipse_of_August_21,_2017',
  2018: 'Tham_Luang_cave_rescue',
  2019: 'Notre-Dame_fire',
  2020: 'COVID-19_pandemic',
  2021: 'January_6_United_States_Capitol_attack',
  2022: 'Russian_invasion_of_Ukraine',
  2023: 'World_Health_Organization',
  2024: '2024_Summer_Olympics',
  2025: 'Belém',
  2026: 'MetLife_Stadium',
};

function isSvgOrGeneric(url) {
  const lower = url.toLowerCase();
  return (
    lower.endsWith('.svg') ||
    lower.includes('.svg.png') ||
    lower.includes('flag_of_') ||
    lower.includes('coat_of_arms') ||
    lower.includes('emblem_of_')
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWikiThumbsBatch(lang, titlesByYear) {
  const entries = Object.entries(titlesByYear);
  const resultByYear = {};
  const BATCH_SIZE = 40;

  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const chunk = entries.slice(i, i + BATCH_SIZE);
    const decodedTitles = chunk.map(([, title]) => decodeURIComponent(title));
    const endpoint =
      `https://${lang}.wikipedia.org/w/api.php` +
      `?action=query&prop=pageimages&pithumbsize=800&pilicense=any&redirects=1&format=json&titles=${encodeURIComponent(decodedTitles.join('|'))}`;

    const res = await fetch(endpoint, {
      headers: { 'User-Agent': USER_AGENT },
    });
    if (!res.ok) {
      throw new Error(`Erro na API ${lang}.wikipedia.org: HTTP ${res.status}`);
    }

    const data = await res.json();
    const normalizedMap = new Map();
    for (const n of data?.query?.normalized || []) {
      normalizedMap.set(n.from, n.to);
    }
    const redirectMap = new Map();
    for (const r of data?.query?.redirects || []) {
      redirectMap.set(r.from, r.to);
    }

    const thumbByTitle = new Map();
    for (const page of Object.values(data?.query?.pages || {})) {
      if (page?.thumbnail?.source) {
        thumbByTitle.set(page.title, page.thumbnail.source);
      }
    }

    for (const [year, rawTitle] of chunk) {
      let title = decodeURIComponent(rawTitle);
      if (normalizedMap.has(title)) title = normalizedMap.get(title);
      if (redirectMap.has(title)) title = redirectMap.get(title);
      const url = thumbByTitle.get(title) || null;
      if (url) {
        resultByYear[year] = url;
      }
    }

    await sleep(250);
  }

  return resultByYear;
}

async function validateImageUrl(url, attempt = 1) {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });

    if (res.status === 429 && attempt <= 3) {
      const retryAfter = Math.min(Number(res.headers.get('retry-after')) || attempt * 2, 5);
      await sleep(retryAfter * 1000);
      return validateImageUrl(url, attempt + 1);
    }

    const contentType = res.headers.get('content-type') || '';
    if (res.status === 200 && contentType.startsWith('image/')) {
      return true;
    }

    const getRes = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': USER_AGENT, Range: 'bytes=0-1023' },
      signal: AbortSignal.timeout(8000),
    });
    if (getRes.status === 429 && attempt <= 3) {
      const retryAfter = Math.min(Number(getRes.headers.get('retry-after')) || attempt * 2, 5);
      await sleep(retryAfter * 1000);
      return validateImageUrl(url, attempt + 1);
    }
    const getType = getRes.headers.get('content-type') || '';
    return (getRes.status === 200 || getRes.status === 206) && getType.startsWith('image/');
  } catch {
    return false;
  }
}

async function main() {
  console.log('Consultando API da Wikipédia em lote (PT e EN)...');
  const ptThumbs = await fetchWikiThumbsBatch('pt', WIKI_TITLES_PT);
  const enThumbs = await fetchWikiThumbsBatch('en', WIKI_TITLES_EN);

  const results = [];
  const missing = [];
  const svgOrGeneric = [];

  for (const item of fatosHistoricos) {
    const ano = item.ano;
    const ptUrl = ptThumbs[ano] || null;
    const enUrl = enThumbs[ano] || null;

    // Prioriza foto raster (não-SVG/genérica): PT -> EN -> fallback SVG PT -> EN
    const candidates = [];
    if (ptUrl && !isSvgOrGeneric(ptUrl)) candidates.push({ url: ptUrl, source: `pt:${WIKI_TITLES_PT[ano]}`, svg: false });
    if (enUrl && !isSvgOrGeneric(enUrl)) candidates.push({ url: enUrl, source: `en:${WIKI_TITLES_EN[ano]}`, svg: false });
    if (ptUrl && isSvgOrGeneric(ptUrl)) candidates.push({ url: ptUrl, source: `pt:${WIKI_TITLES_PT[ano]}`, svg: true });
    if (enUrl && isSvgOrGeneric(enUrl)) candidates.push({ url: enUrl, source: `en:${WIKI_TITLES_EN[ano]}`, svg: true });

    let chosen = null;
    for (const candidate of candidates) {
      const ok = await validateImageUrl(candidate.url);
      await sleep(150);
      if (ok) {
        chosen = candidate;
        break;
      }
    }

    if (!chosen) {
      missing.push(ano);
      results.push({ ano: item.ano, fato: item.fato, imagem: '' });
    } else {
      if (chosen.svg) {
        svgOrGeneric.push({ ano, url: chosen.url, source: chosen.source });
      }
      results.push({ ano: item.ano, fato: item.fato, imagem: chosen.url });
    }
  }

  console.log(`Total processado: ${results.length}`);
  console.log(`Sem imagem (${missing.length}):`, missing);
  console.log(`SVG/Genéricas (${svgOrGeneric.length}):`);
  for (const s of svgOrGeneric) {
    console.log(`  ${s.ano} [${s.source}]: ${s.url}`);
  }

  if (missing.length > 0) {
    process.exitCode = 1;
    return;
  }

  const lines = [
    'const fatosHistoricos = [',
    ...results.map(
      (item, idx) =>
        `  { ano: ${item.ano}, fato: ${JSON.stringify(item.fato)}, imagem: ${JSON.stringify(item.imagem)} }${idx < results.length - 1 ? ',' : ''}`
    ),
    '];',
    '',
    'module.exports = { fatosHistoricos };',
    '',
  ];

  const outputPath = path.join(__dirname, '..', 'fatos.js');
  fs.writeFileSync(outputPath, lines.join('\n'), 'utf8');
  console.log(`fatos.js atualizado com sucesso (${results.length} itens).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
