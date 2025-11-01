$ConfigDirTxt = "~/.ssh/sealos/"
$ConfigDir = "$HOME\.ssh\sealos\"
$SSHConfigFile = "$HOME\.ssh\config"

$ConfigFileTxt = "~/.ssh/sealos/devbox_config"
$ConfigFile = "$ConfigDir\devbox_config"

$PrivateKey = @"
-----BEGIN OPENSSH PRIVATE KEY-----
b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtz
c2gtZWQyNTUxOQAAACBxhUNC/PQ+gxA2BWJMAK297VZpuAE6/DCRvCh1NII1cgAA
AIgiKAucIigLnAAAAAtzc2gtZWQyNTUxOQAAACBxhUNC/PQ+gxA2BWJMAK297VZp
uAE6/DCRvCh1NII1cgAAAED6lmSB/jDBMAeFEdwK+eKEbrEsRNInPQfus/465etR
zXGFQ0L89D6DEDYFYkwArb3tVmm4ATr8MJG8KHU0gjVyAAAAAAECAwQF
-----END OPENSSH PRIVATE KEY-----

"@

$Name = "hzh.sealos.run_ns-4f82ff45_file-transfer-app"
$HostName = "hzh.sealos.run"
$Port = "44955"
$User = "devbox"

$IdentityFileTxt = "${ConfigDirTxt}$Name"
$IdentityFile = "$ConfigDir$Name"
$HostEntry = "Host $Name`n  HostName $HostName`n  Port $Port`n  User $User`n  IdentityFile $IdentityFileTxt`n  IdentitiesOnly yes`n  StrictHostKeyChecking no"

# Check if the configuration directory exists
if (-Not (Test-Path $ConfigDir)) {
    New-Item -ItemType Directory -Path $ConfigDir -Force | Out-Null
}

# Check if the configuration file exists
if (-Not (Test-Path $ConfigFile)) {
    New-Item -ItemType File -Path $ConfigFile -Force | Out-Null
}

# Check if the default config exists
if (-Not (Test-Path $SSHConfigFile)) {
    New-Item -ItemType File -Path $SSHConfigFile -Force | Out-Null
}

# Check if the .ssh/config file contains the Include statement
if (-Not (Get-Content $SSHConfigFile)) {
    Add-Content -Path $SSHConfigFile -Value "Include $ConfigFileTxt`n"
} else {
    if (-Not (Select-String -Path $SSHConfigFile -Pattern "Include $ConfigFileTxt")) {
        (Get-Content $SSHConfigFile) | ForEach-Object {
            if ($_ -eq (Get-Content $SSHConfigFile)[0]) {
                "Include $ConfigFileTxt`n$_"
            } else {
                $_
            }
        } | Set-Content $SSHConfigFile
    }
}

# Write the private key to the file
$PrivateKey | Set-Content -Path $IdentityFile -Force

# Check if a host with the same name exists
if (Select-String -Path $ConfigFile -Pattern "^Host $Name") {
    $newContent = @()
    $skip = $false

    (Get-Content $ConfigFile) | ForEach-Object {
        if ($_ -match "^Host $Name$") {
            $skip = $true
            $newContent += $HostEntry
        }
        elseif ($_ -match "^Host ") {
            $skip = $false
            $newContent += $_
        }
        elseif (-not $skip) {
            $newContent += $_
        }
    }

    $newContent | Set-Content $ConfigFile
} else {
    # Append to the end of the file
    Add-Content -Path $ConfigFile -Value $HostEntry
}
