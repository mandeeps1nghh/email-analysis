import kagglehub

# Download latest version
path = kagglehub.dataset_download("prajwalkanade/sentiment-analysis-word-lists-dataset")

print("Path to dataset files:", path)