"""Generate a contribution calendar from the public-facing GitHub GraphQL API."""
import datetime as dt
import html
import json
import os
from pathlib import Path
import urllib.request

QUERY = '''query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date weekday contributionLevel } }
      }
    }
  }
}'''


def render(calendar):
    weeks = calendar['weeks']
    palette = dict(NONE='#1b2734', FIRST_QUARTILE='#214c47', SECOND_QUARTILE='#2e7866', THIRD_QUARTILE='#43ad91', FOURTH_QUARTILE='#80efc8')
    out = ['<svg xmlns="http://www.w3.org/2000/svg" width="960" height="220" viewBox="0 0 960 220" role="img" aria-labelledby="t d">',
           '<title id="t">GitHub contribution stream</title>',
           '<desc id="d">Actual contribution calendar returned by GitHub, with an animated scan line.</desc>',
           '<rect x="1" y="1" width="958" height="218" rx="16" fill="#0d131e" stroke="#35485b" stroke-width="2"/>',
           '<g font-family="monospace">',
           '<text x="24" y="31" fill="#64dfbd" font-size="14" letter-spacing="1.5">CONTRIBUTION STREAM</text>',
           f'<text x="936" y="31" text-anchor="end" font-size="13" fill="#b1c5d7">{int(calendar["totalContributions"]):,} contributions</text>']
    step = min(16, 908 / max(1, len(weeks)))
    for col, week in enumerate(weeks):
        for day in week['contributionDays']:
            x = 25 + col * step
            y = 65 + int(day['weekday']) * 16
            color = palette[day['contributionLevel']]
            date = html.escape(day['date'])
            out.append(f'<rect x="{x:.2f}" y="{y}" width="{step-3:.2f}" height="13" rx="2" fill="{color}"><title>{date}</title></rect>')
        days = week['contributionDays']
        if days:
            date = dt.date.fromisoformat(days[0]['date'])
            if date.day <= 7:
                out.append(f'<text x="{25 + col*step:.2f}" y="57" fill="#8194a7" font-size="10">{date:%b}</text>')
    end = 25+step*len(weeks)
    out += [f'<path d="M23 61V178" stroke="#a6ffe8" stroke-width="2" opacity=".6"><animateTransform attributeName="transform" type="translate" values="0 0;{end-23:.2f} 0;0 0" keyTimes="0;.99;1" dur="12s" repeatCount="indefinite"/></path>',
            '<text x="24" y="201" font-size="11" fill="#91a5b7">GITHUB / LAST 12 MONTHS</text>',
            '<text x="936" y="201" text-anchor="end" font-size="11" fill="#91a5b7">DAILY SYNC</text>', '</g></svg>']
    return '\n'.join(out) + '\n'


def main():
    login = os.environ['GITHUB_REPOSITORY_OWNER']
    token = os.environ['GH_TOKEN']
    req = urllib.request.Request('https://api.github.com/graphql', data=json.dumps({'query': QUERY, 'variables': {'login': login}}).encode(), headers={'Authorization': 'Bearer '+token, 'Content-Type': 'application/json', 'User-Agent': 'profile-contribution-generator'})
    with urllib.request.urlopen(req, timeout=30) as response:
        payload = json.load(response)
    if payload.get('errors'):
        raise RuntimeError(str(payload['errors']))
    calendar = payload['data']['user']['contributionsCollection']['contributionCalendar']
    if not calendar['weeks']:
        raise RuntimeError('No contribution weeks returned; keeping existing SVG.')
    dest = Path(__file__).resolve().parents[1] / 'assets' / 'activity.svg'
    dest.write_text(render(calendar), encoding='utf-8')

if __name__ == '__main__':
    main()
