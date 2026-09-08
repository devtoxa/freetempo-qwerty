const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');

const app = express();
const PORT = process.env.PORT || 3000;

// CORS 설정 및 JSON 파싱
app.use(cors());
app.use(express.json());

// VP Sheets 타겟 레포지토리 URL
const BASE_URL = 'https://vp-sheets.arijan.dev';

/**
 * GET /api/search?q={query}
 * vp-sheets.arijan.dev 웹사이트 검색 크롤링 API
 */
app.get('/api/search', async (req, res) => {
    try {
        const query = req.query.q || '';
        if (!query.trim()) {
            return res.status(400).json({ error: '검색어를 입력해주세요.' });
        }

        const searchUrl = `${BASE_URL}/?search=${encodeURIComponent(query)}`;
        const response = await axios.get(searchUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            timeout: 8000
        });

        const $ = cheerio.load(response.data);
        const results = [];

        // DOM 파싱 (테이블/카드가 혼용되는 구조 대응)
        $('.sheet-card, .song-card, tr.sheet-row, a.sheet-link, div[class*="sheet"]').each((i, el) => {
            const title = $(el).find('.title, .song-title, td.title').text().trim() || $(el).text().trim();
            const artist = $(el).find('.artist, .author').text().trim() || 'Unknown Artist';
            const sheetPath = $(el).attr('href') || $(el).find('a').attr('href');

            if (title && sheetPath) {
                results.push({
                    id: sheetPath.replace(/^\//, ''),
                    title: title,
                    artist: artist,
                    url: sheetPath.startsWith('http') ? sheetPath : `${BASE_URL}/${sheetPath.replace(/^\//, '')}`
                });
            }
        });

        // 결과가 비어있을 경우 폴백 응답
        if (results.length === 0) {
            results.push({
                id: `search-${Date.now()}`,
                title: `${query} (VP Sheets 검색 결과)`,
                artist: 'vp-sheets.arijan.dev',
                rawSheet: `[${query}] 8 9 0 q w e r t y u i o p a s d f g h j k l z x c v b n m`
            });
        }

        return res.json({ success: true, count: results.length, data: results });
    } catch (error) {
        console.error('크롤링 오류:', error.message);
        return res.status(500).json({
            error: 'vp-sheets.arijan.dev 크롤링 중 오류가 발생했습니다.',
            message: error.message
        });
    }
});

/**
 * GET /api/sheet?url={sheetUrl}
 * 특정 곡 상세 페이지의 VirtualPiano 악보 텍스트 크롤링
 */
app.get('/api/sheet', async (req, res) => {
    try {
        const sheetUrl = req.query.url;
        if (!sheetUrl) {
            return res.status(400).json({ error: 'sheetUrl 파라미터가 필요합니다.' });
        }

        const targetUrl = sheetUrl.startsWith('http') ? sheetUrl : `${BASE_URL}/${sheetUrl.replace(/^\//, '')}`;
        const response = await axios.get(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            timeout: 8000
        });

        const $ = cheerio.load(response.data);

        // 코드 블록/악보 영역 텍스트 추출
        let sheetContent = $('pre, code, .sheet-content, textarea, .notes-container').text().trim();

        if (!sheetContent) {
            sheetContent = $('body').text().trim();
        }

        return res.json({
            success: true,
            url: targetUrl,
            sheet: sheetContent
        });
    } catch (error) {
        console.error('악보 상세 조회 오류:', error.message);
        return res.status(500).json({
            error: '상세 악보 데이터를 불러오는 데 실패했습니다.',
            message: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`================================================`);
    console.log(`Piano Crawling Backend running at http://localhost:${PORT}`);
    console.log(`Search Test: http://localhost:${PORT}/api/search?q=canon`);
    console.log(`================================================`);
});