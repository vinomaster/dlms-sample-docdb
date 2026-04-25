#!/bin/bash
awslocal s3 mb s3://dlms-attachments
awslocal s3 mb s3://dlms-backups
echo "LocalStack S3 buckets created: dlms-attachments, dlms-backups"
