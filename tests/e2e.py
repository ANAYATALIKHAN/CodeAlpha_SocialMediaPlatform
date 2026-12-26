from playwright.sync_api import sync_playwright, expect
import base64
B='http://localhost:5066/'
png=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpMIQAAAABJRU5ErkJggg==')
img={'name':'a.png','mimeType':'image/png','buffer':png}
errors=[]
with sync_playwright() as p:
    br=p.chromium.launch()
    def user(name,w):
        pg=br.new_context(viewport={'width':w,'height':800}).new_page()
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('console',lambda m:m.type=='error' and errors.append(m.text))
        pg.on('dialog',lambda d:d.accept())
        pg.goto(B+'register.html')
        for k,v in dict(name=name,username=name,email=name+'@x.com',password='secret123',confirmPassword='secret123').items(): pg.fill(f'[name={k}]',v)
        pg.click('form button'); expect(pg.get_by_text('Your feed')).to_be_visible(); return pg
    a=user('alice',1280); b=user('bobby',375)
    a.fill('[name=content]','Hello <b>world</b>'); a.set_input_files('[name=image]',img); a.click('text=Publish')
    expect(a.locator('.photo')).to_be_visible(); expect(a.get_by_text('Hello <b>world</b>')).to_be_visible()
    b.reload(); b.click('text=♡ Like'); expect(b.get_by_text('♥ Liked (1)')).to_be_visible()
    b.click('text=♥ Liked'); expect(b.get_by_text('♡ Like (0)')).to_be_visible()
    b.click('text=Comments (0)'); b.fill('[name=text]','Nice'); b.click('button:text-is("Comment")'); expect(b.get_by_text('Comments (1)')).to_be_visible()
    b.click('.comment >> text=Delete'); expect(b.get_by_text('Comments (0)')).to_be_visible()
    b.goto(B+'discover.html'); b.fill('[name=q]','ali'); expect(b.locator('.row')).to_have_count(1)
    b.click('button:text-is("Follow")'); expect(b.get_by_text('1 followers')).to_be_visible()
    b.click('.who strong'); b.click('text=1 followers'); expect(b.get_by_role('heading',name='Followers')).to_be_visible(); expect(b.get_by_text('@bobby')).to_be_visible()
    b.click('button:text-is("Unfollow")'); expect(b.get_by_text('0 followers')).to_be_visible()
    a.click('button:text-is("Edit")'); a.fill('.editor textarea','Edited'); a.click('text=Save changes'); expect(a.get_by_text('Edited',exact=True)).to_be_visible()
    a.click('button:text-is("Delete")'); expect(a.get_by_text('Edited',exact=True)).to_have_count(0)
    a.goto(B+'edit-profile.html'); a.fill('[name=bio]','My bio'); a.set_input_files('[name=avatar]',img); a.click('text=Save changes')
    expect(a.get_by_text('My bio')).to_be_visible(); expect(a.locator('img.avatar')).to_be_visible()
    for pg in (a,b):
        for n in ['index','discover','create-post','profile','edit-profile']:
            pg.goto(B+n+'.html'); pg.wait_for_load_state('networkidle')
            assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth'),n
    b.screenshot(path='mobile.png'); a.screenshot(path='desktop.png')
    a.click('text=Log out'); expect(a).to_have_url(B+'login.html')
    a.fill('[name=identifier]','alice'); a.fill('[name=password]','wrongpass'); a.click('form button'); expect(a.get_by_text('Invalid credentials')).to_be_visible()
    a.fill('[name=password]','secret123'); a.click('form button'); expect(a.get_by_text('Your feed')).to_be_visible()
    br.close()
print('E2E PASS; console errors:',[e for e in errors if '401' not in e])
