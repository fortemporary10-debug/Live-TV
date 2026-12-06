path = r"D:\Antigravity\Projects\sae-rit-tool-management\public\index.html"
js_path = r"D:\Antigravity\Projects\sae-rit-tool-management\loadreturns_function.js"

with open(path, 'rb') as f:
    content = f.read()

with open(js_path, 'rb') as f:
    js = f.read()

# Find start of loadReturns
start_marker = b"async function loadReturns() {"
start_pos = content.find(start_marker)
if start_pos == -1:
    print("ERROR: Could not find start of loadReturns")
else:
    # Find end - the closing } before // ---- History ----
    end_marker = b"\n// ---- History ----"
    end_pos = content.find(end_marker, start_pos)
    if end_pos == -1:
        end_marker = b"\r\n// ---- History ----"
        end_pos = content.find(end_marker, start_pos)
    
    if end_pos != -1:
        # Find the closing brace of the function (last } before end_marker)
        brace_pos = content.rfind(b"}", start_pos, end_pos)
        if brace_pos != -1:
            func_end = brace_pos + 1
            content = content[:start_pos] + js + content[func_end:]
            
            with open(path, 'wb') as f:
                f.write(content)
            
            print("loadReturns replaced and verifyStudentReturn added")
        else:
            print("ERROR: Could not find closing brace")
    else:
        print("ERROR: Could not find end marker")

print("Done")
