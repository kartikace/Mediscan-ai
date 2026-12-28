import os
import requests
import json

api_key = 'rnd_82xRJgCHSMGeU8WboNoPIjkLDXdE'
headers = {'Authorization': f'Bearer {api_key}', 'Accept': 'application/json'}

service_id = 'srv-d7o4mo3rjlhs73asijng'

print('Fetching env vars...')
env_res = requests.get(f'https://api.render.com/v1/services/{service_id}/env-vars', headers=headers)
current_vars = env_res.json()

print('Current keys on Render:')
for item in current_vars:
    print('-', item['envVar']['key'])

# Let's add DEBUG=true safely
new_vars = []
found_debug = False
for item in current_vars:
    k = item['envVar']['key']
    v = item['envVar']['value']
    if k == 'DEBUG':
        v = 'true'
        found_debug = True
    new_vars.append({'key': k, 'value': v})

if not found_debug:
    new_vars.append({'key': 'DEBUG', 'value': 'true'})

print('Updating env vars safely...')
update_res = requests.put(f'https://api.render.com/v1/services/{service_id}/env-vars', headers=headers, json=new_vars)
if update_res.status_code == 200:
    print('Successfully updated env vars!')
    deploy_res = requests.post(f'https://api.render.com/v1/services/{service_id}/deploys', headers=headers)
    print('Triggered new deployment:', deploy_res.status_code)
else:
    print('Failed to update:', update_res.text)
