#!/bin/bash -eu
#
# Args: deploy.sh <1.ENVIRONMENT> <2.region> <3.app name> <4.service name> <5.container image> <6.container tag>
#   deploy-ecs.sh ${{ env.ENVIRONMENT }} ${{ env.REGION }} $CLUSTER $SERVICE $ECR_REGISTRY/$ECR_REPOSITORY $IMAGE_TAG
#
export ENVIRONMENT=$1
export REGION=$2
export CLUSTER=$3
export SERVICE_NAME=$4
export CONTAINER_IMAGE=$5
export CONTAINER_TAG=$6
export APP_REVISION=$6

export JSON_TASK_MIGRATION_FILE=newtask-${ENVIRONMENT}-migration.json
export JSON_USER_INITIAL_FILE=newtask-${ENVIRONMENT}-server-initial.json

aws ecs describe-task-definition \
  --region $REGION \
  --task-definition ${SERVICE_NAME} \
  --query taskDefinition |
  jq '.containerDefinitions[0].image = "'"$CONTAINER_IMAGE"':'"$CONTAINER_TAG"'"' |
  jq '.containerDefinitions[0].environment[.containerDefinitions[0].environment | length] |= . + {"name": "APP_REVISION", "value": "'"${APP_REVISION}"'" }' |
  jq '.containerDefinitions[0].entryPoint = ["sh","-c"]' |
  jq '.containerDefinitions[0].command = ["pnpm migrate:up"]' |
  jq '.family = "'${SERVICE_NAME}'-db-migration"' |
  jq '.containerDefinitions[0].name = "'${SERVICE_NAME}'-db-migration"' |
  jq 'del(.status)' |
  jq 'del(.revision)' |
  jq 'del(.compatibilities)' |
  jq 'del(.taskDefinitionArn)'|
  jq 'del(.requiresAttributes)'|
  jq 'del(.registeredBy)'|
  jq 'del(.registeredAt)' \
  > ${JSON_TASK_MIGRATION_FILE}

echo "========= Prepare Task Def Completed =========="
