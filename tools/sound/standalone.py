"""Bundle the reviewer with both audio engines for local use without a server."""
from pathlib import Path
import base64,re,sys
root = Path(__file__).resolve().parents[1]
def inline(match):
    code = (root/match[2]).read_text()
    assert '</script' not in code.lower()
    return '<script'+match[1]+'>'+code+'</script>'
page = re.sub(r'<script(.*?) src="(.*?)"></script>',inline,(root/'sound-room.html').read_text())
page = re.sub(r'<footer>.*?<span id="saveState">','<footer><span id="saveState">',page)
font = base64.b64encode((root/'../assets/fraunces-latin.woff2').read_bytes()).decode()
Path(sys.argv[1]).write_text(page.replace('../assets/fraunces-latin.woff2','data:font/woff2;base64,'+font))
