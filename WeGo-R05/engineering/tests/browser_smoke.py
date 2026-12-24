"""Mobile UI smoke. Run against isolated local static copy; no real transactions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]/'dist'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':375,'height':667},device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'index.html').as_uri())
    page.locator('button[data-a="profile"]').click()
    page.locator('button[data-a="showcase"]').click()
    page.locator('button[data-a="engineeringLab"]').click()
    page.wait_for_url('**/engineering/index.html')
    page.get_by_role('button',name='模拟四人确认/付款').click()
    assert '不能出发' in page.locator('#status').inner_text()
    page.get_by_role('button',name='模拟有效场馆回执').click()
    assert '可出发' in page.locator('#status').inner_text()
    page.get_by_role('button',name='换人 / 改期').click()
    assert '不能出发' in page.locator('#status').inner_text()
    page.get_by_role('button',name='模拟有效场馆回执').click()
    assert '不能出发' in page.locator('#status').inner_text()
    page.get_by_role('button',name='模拟四人确认/付款').click()
    page.get_by_role('button',name='模拟有效场馆回执').click()
    page.get_by_role('button',name='回执过期 +121秒').click()
    assert '不能出发' in page.locator('#status').inner_text()
    page.get_by_role('button',name='模拟有效场馆回执').click()
    page.get_by_role('button',name='核实本人到场').click()
    page.get_by_role('button',name='领取活动章').click()
    assert '未确认' in page.locator('#facts').inner_text()
    page.get_by_role('button',name='模拟双方确认同场').click()
    assert '未确认' not in page.locator('#facts').inner_text()
    assert len(page.locator('#solver details').all())==5
    assert page.locator('#checks li').count()>=15
    page.get_by_role('link',name='返回原型').click()
    page.wait_for_url('**/index.html#check')
    assert page.get_by_role('dialog').is_visible()
    assert not errors, errors
    print('PASS 375×667 Chromium: original entry, engineering transitions, solver/results, return; 0 JS page errors')
    browser.close()
