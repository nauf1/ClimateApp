# Clean Repository Setup Guide

## Status: ✅ Repository Cleaned Successfully

### What Was Fixed
1. **Removed Large Files**: Purged parquet files (102.53 MB) from entire git history that exceeded GitHub's 100 MB file size limit
2. **Configured Branch Tracking**: Set main branch to track origin/main
3. **Clean Push**: Successfully pushed cleaned repository to GitHub

### Current Repository Status
- **Repository**: `https://github.com/nauf1/metboard.git`
- **Local Branch**: main (tracking origin/main)
- **Status**: Clean - no uncommitted changes
- **Working Tree**: Clean

### How to Make Future Commits

#### 1. Check Status Before Committing
```bash
git status
git diff                    # View all changes
git diff --cached          # View staged changes
```

#### 2. Stage Changes
```bash
# Stage specific files
git add path/to/file

# Stage all changes
git add .

# Interactive staging
git add -p
```

#### 3. Commit
```bash
git commit -m "Clear, descriptive commit message"
```

#### 4. Push to GitHub
```bash
git push origin main
```

### Important: Files to Avoid

The `.gitignore` file is already configured. **DO NOT commit** these file types:

```
# Large Data Files
*.parquet           # Parquet files
data_processed/     # Processed data folder
archive/            # Archive data folder
data/               # Raw data folder

# Python Cache
__pycache__/
*.pyc
*.pyo
.ipynb_checkpoints/

# Virtual Environments
venv/
.venv/
env/
```

### Recommended Workflow for Large Files

If you need to track large data files (>100 MB):

1. **Use Git Large File Storage (LFS)**
   ```bash
   git lfs install
   git lfs track "*.parquet"
   git add .gitattributes
   git commit -m "Configure Git LFS for parquet files"
   ```

2. **Or store them elsewhere** (cloud storage, external drive)

### Troubleshooting

#### If a commit fails:
```bash
# Check what's blocking the push
git push origin main --verbose

# If file size error appears:
# - Remove the file from tracking: git rm --cached filename
# - Add to .gitignore
# - Commit the change: git commit -m "Remove large file"
# - Try pushing again
```

#### To undo last commit (before pushing):
```bash
git reset --soft HEAD~1
# Modify files as needed
git commit -m "Corrected commit message"
```

### Next Steps

✅ Repository is ready for commits
- Run `git status` to verify clean state
- Use the workflow above for all future commits
- Monitor file sizes before committing large files

---

**Last Updated**: 2026-04-06  
**Repository**: metboard
